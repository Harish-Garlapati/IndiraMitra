import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { decimalStringToPaise, paiseToDecimalString } from '../../contracts/shared-types';
import { PrismaService } from '../database/prisma.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';
import { computeNormalBalanceDeltaPaise } from '../common/services/ledger.service';

export type LedgerCheckType =
  | 'SAVINGS_BALANCE_PARITY'
  | 'SAVINGS_AGGREGATE_PARITY'
  | 'SHG_CORPUS_PARITY'
  | 'LOAN_PRINCIPAL_PARITY'
  | 'JOURNAL_BALANCE'
  | 'MISSING_JOURNAL'
  | 'ORPHAN_JOURNAL'
  | 'MISCLASSIFIED_ACCOUNT'
  | 'FINANCIAL_ACCOUNT_PARITY'
  | 'PAYMENT_SETTLEMENT_PARITY'
  | 'REVERSAL_PARITY';

export type LedgerDiscrepancyStatus =
  | 'MATCHED'
  | 'MISMATCH'
  | 'MISSING_JOURNAL'
  | 'ORPHAN_JOURNAL'
  | 'MISCLASSIFIED_ACCOUNT'
  | 'POLICY_PENDING';

export interface LedgerAuditDiscrepancy {
  checkType: LedgerCheckType;
  accountIdentifier: string;
  account?: string;
  expectedBalance: string;
  expectedAmount?: string;
  actualBalance: string;
  actualAmount?: string;
  difference: string;
  sourceRecord?: string;
  sourceRecords: string[];
  status: LedgerDiscrepancyStatus;
  resolutionReference: string | null;
}

export interface CollectionsClassificationBreakdown {
  pendingCollections: { count: number; amount: string };
  confirmedCollections: { count: number; amount: string };
  failedCollections: { count: number; amount: string };
  reversedCollections: { count: number; amount: string };
  availableFunds: string;
}

export interface LedgerAuditReport {
  executedAt: string;
  scope: { statewide: boolean; shgId: number | null };
  readOnlyNonMutating: true;
  summary: {
    journalsBalanced: boolean;
    accountClassificationValid: boolean;
    subledgerBalancesConsistent: boolean;
    financialAccountBalancesSynchronized: boolean;
    paymentSettlementConsistent: boolean;
    reversalsComplete: boolean;
    totalDiscrepancies: number;
    byStatus: Record<string, number>;
  };
  collectionsBreakdown: CollectionsClassificationBreakdown;
  financialAccountAudit: LedgerAuditDiscrepancy[];
  discrepancies: LedgerAuditDiscrepancy[];
}

@Injectable()
export class LedgerReconciliationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoScope: GeographyScopeService,
  ) {}

  /**
   * Executes repeatable, strictly read-only reconciliation checks across subledgers,
   * payments, reversals, journal entries, and chart-of-accounts cached balances.
   * Never modifies any financial balances on failure.
   */
  async auditLedger(user: AuthenticatedContext, shgId?: number): Promise<LedgerAuditReport> {
    if (shgId !== undefined && (!Number.isInteger(shgId) || shgId <= 0)) {
      throw new BadRequestException('shgId must be a positive integer');
    }
    const isStatewide = this.geoScope.hasStatewideAccess(user);
    const scopeWhere = this.geoScope.buildShgWhere(user);

    if (!isStatewide && !shgId) {
      throw new ForbiddenException('Non-statewide administrators must specify an authorized shgId for ledger audit');
    }
    if (shgId) {
      const accessible = await this.prisma.shg.findFirst({
        where: { AND: [scopeWhere, { id: shgId }] },
        select: { id: true },
      });
      if (!accessible) {
        throw new ForbiddenException('Target SHG is outside your authorized geographic scope');
      }
    }

    const shgFilter = shgId ? { shgId } : {};

    const [
      savingsAccounts,
      savingsTransactions,
      adjustments,
      loanAccounts,
      loanDisbursements,
      loanRepayments,
      payments,
      financialAccounts,
      journalEntries,
      openReconExceptions,
    ] = await Promise.all([
      this.prisma.savingsAccount.findMany({
        where: shgFilter,
        orderBy: { id: 'asc' },
      }),
      this.prisma.savingsTransaction.findMany({
        where: shgFilter,
        orderBy: { id: 'asc' },
      }),
      this.prisma.financialAdjustment.findMany({
        where: shgId ? { originalTransaction: { shgId } } : undefined,
        include: { originalTransaction: { select: { id: true, shgId: true, transactionNumber: true, savingsAccountId: true } } },
        orderBy: { id: 'asc' },
      }),
      this.prisma.loanAccount.findMany({
        where: shgFilter,
        orderBy: { id: 'asc' },
      }),
      this.prisma.loanDisbursement.findMany({
        where: shgId ? { loanAccount: { shgId } } : undefined,
        include: { loanAccount: { select: { id: true, loanNumber: true, lenderCategory: true, shgId: true } } },
        orderBy: { id: 'asc' },
      }),
      this.prisma.loanRepayment.findMany({
        where: shgId ? { loanAccount: { shgId } } : undefined,
        include: { loanAccount: { select: { id: true, loanNumber: true, shgId: true } } },
        orderBy: { id: 'asc' },
      }),
      this.prisma.payment.findMany({
        where: shgFilter,
        orderBy: { id: 'asc' },
      }),
      !shgId ? this.prisma.financialAccount.findMany({ orderBy: { code: 'asc' } }) : Promise.resolve([]),
      !shgId
        ? this.prisma.journalEntry.findMany({
            include: { lines: { include: { financialAccount: true } } },
            orderBy: { id: 'asc' },
          })
        : Promise.resolve([]),
      this.prisma.reconciliationException.findMany({
        where: { status: 'OPEN' },
        select: { id: true, paymentRef: true },
      }),
    ]);

    const discrepancies: LedgerAuditDiscrepancy[] = [];
    const openExcByRef = new Map<string, string>();
    for (const exc of openReconExceptions) {
      if (exc.paymentRef) {
        openExcByRef.set(exc.paymentRef, `RECON-EXC-${exc.id}`);
      }
    }

    // ------------------------------------------------------------------------
    // CHECK 1: Savings transaction totals & aggregate consistency vs savings_accounts
    // ------------------------------------------------------------------------
    const savTxSumByAcc = new Map<number, bigint>();
    const depositSumByShg = new Map<number, bigint>();
    for (const tx of savingsTransactions) {
      const amt = decimalStringToPaise(tx.amount.toString());
      savTxSumByAcc.set(tx.savingsAccountId, (savTxSumByAcc.get(tx.savingsAccountId) ?? 0n) + amt);
      depositSumByShg.set(tx.shgId, (depositSumByShg.get(tx.shgId) ?? 0n) + amt);
    }

    const memberBalSumByShg = new Map<number, bigint>();
    const corpusAccByShg = new Map<number, { accountNumber: string; balance: bigint }>();

    let subledgerBalancesConsistent = true;
    for (const acc of savingsAccounts) {
      const curBal = decimalStringToPaise(acc.currentBalance.toString());
      const totDep = decimalStringToPaise(acc.totalDeposited.toString());
      const totWith = decimalStringToPaise(acc.totalWithdrawn.toString());

      if (acc.accountScope === 'MEMBER') {
        const expectedTxBal = savTxSumByAcc.get(acc.id) ?? 0n;
        if (expectedTxBal !== curBal) {
          subledgerBalancesConsistent = false;
          discrepancies.push({
            checkType: 'SAVINGS_BALANCE_PARITY',
            accountIdentifier: acc.accountNumber,
            expectedBalance: paiseToDecimalString(expectedTxBal),
            actualBalance: paiseToDecimalString(curBal),
            difference: paiseToDecimalString(curBal - expectedTxBal),
            sourceRecords: [`savings_account:${acc.id}`, `shg:${acc.shgId}`],
            status: 'MISMATCH',
            resolutionReference: null,
          });
        }
        memberBalSumByShg.set(acc.shgId, (memberBalSumByShg.get(acc.shgId) ?? 0n) + curBal);
      } else if (acc.accountScope === 'SHG_CORPUS') {
        corpusAccByShg.set(acc.shgId, { accountNumber: acc.accountNumber, balance: curBal });
        const expectedCorpus = depositSumByShg.get(acc.shgId) ?? 0n;
        if (expectedCorpus !== curBal) {
          subledgerBalancesConsistent = false;
          discrepancies.push({
            checkType: 'SAVINGS_BALANCE_PARITY',
            accountIdentifier: acc.accountNumber,
            expectedBalance: paiseToDecimalString(expectedCorpus),
            actualBalance: paiseToDecimalString(curBal),
            difference: paiseToDecimalString(curBal - expectedCorpus),
            sourceRecords: [`savings_account:${acc.id}`, `shg:${acc.shgId}`],
            status: 'MISMATCH',
            resolutionReference: null,
          });
        }
      }

      const aggExpected = totDep - totWith;
      if (aggExpected !== curBal) {
        subledgerBalancesConsistent = false;
        discrepancies.push({
          checkType: 'SAVINGS_AGGREGATE_PARITY',
          accountIdentifier: acc.accountNumber,
          expectedBalance: paiseToDecimalString(aggExpected),
          actualBalance: paiseToDecimalString(curBal),
          difference: paiseToDecimalString(curBal - aggExpected),
          sourceRecords: [`savings_account:${acc.id}`],
          status: 'MISMATCH',
          resolutionReference: 'POLICY-OR-HISTORICAL-REVERSAL-AGG',
        });
      }
    }

    for (const [sId, corp] of corpusAccByShg.entries()) {
      const memSum = memberBalSumByShg.get(sId) ?? 0n;
      if (corp.balance !== memSum) {
        subledgerBalancesConsistent = false;
        discrepancies.push({
          checkType: 'SHG_CORPUS_PARITY',
          accountIdentifier: corp.accountNumber,
          expectedBalance: paiseToDecimalString(memSum),
          actualBalance: paiseToDecimalString(corp.balance),
          difference: paiseToDecimalString(corp.balance - memSum),
          sourceRecords: [`shg:${sId}`],
          status: 'MISMATCH',
          resolutionReference: null,
        });
      }
    }

    // ------------------------------------------------------------------------
    // CHECK 2: Loan repayment records vs loan outstanding principal & repaid sums
    // ------------------------------------------------------------------------
    const repByLoan = new Map<number, { prin: bigint; int: bigint; fee: bigint; refs: string[] }>();
    for (const rep of loanRepayments) {
      const entry = repByLoan.get(rep.loanAccountId) ?? { prin: 0n, int: 0n, fee: 0n, refs: [] };
      entry.prin += decimalStringToPaise(rep.principalAllocated.toString());
      entry.int += decimalStringToPaise(rep.interestAllocated.toString());
      entry.fee += decimalStringToPaise(rep.feeAllocated.toString());
      entry.refs.push(rep.repaymentNumber);
      repByLoan.set(rep.loanAccountId, entry);
    }

    for (const loan of loanAccounts) {
      if (!['ACTIVE', 'OVERDUE', 'CLOSED'].includes(loan.status)) continue;
      const disb = decimalStringToPaise(loan.disbursedPrincipal.toString());
      const outPrin = decimalStringToPaise(loan.outstandingPrincipal.toString());
      const repPrin = decimalStringToPaise(loan.totalRepaidPrincipal.toString());
      const sums = repByLoan.get(loan.id) ?? { prin: 0n, int: 0n, fee: 0n, refs: [] };
      const expectedOutPrin = disb - sums.prin;

      if (expectedOutPrin !== outPrin || sums.prin !== repPrin) {
        subledgerBalancesConsistent = false;
        discrepancies.push({
          checkType: 'LOAN_PRINCIPAL_PARITY',
          accountIdentifier: loan.loanNumber,
          expectedBalance: paiseToDecimalString(expectedOutPrin),
          actualBalance: paiseToDecimalString(outPrin),
          difference: paiseToDecimalString(outPrin - expectedOutPrin),
          sourceRecords: [loan.loanNumber, ...sums.refs],
          status: 'MISMATCH',
          resolutionReference: null,
        });
      }
    }

    // ------------------------------------------------------------------------
    // CHECK 3 & 4 (Statewide GL): Journal parity, missing/orphan JEs, classification, financial_accounts.balance
    // ------------------------------------------------------------------------
    let journalsBalanced = true;
    let accountClassificationValid = true;
    let financialAccountBalancesSynchronized = true;
    const financialAccountAudit: LedgerAuditDiscrepancy[] = [];

    if (!shgId) {
      const jeByRefKey = new Map<string, (typeof journalEntries)[number]>();
      const drCrByAccId = new Map<number, { dr: bigint; cr: bigint }>();

      const savTxById = new Map(savingsTransactions.map((t) => [t.id, t]));
      const adjById = new Map(adjustments.map((a) => [a.id, a]));
      const disbById = new Map(loanDisbursements.map((d) => [d.id, d]));
      const repById = new Map(loanRepayments.map((r) => [r.id, r]));

      for (const je of journalEntries) {
        const key = `${je.referenceType}:${je.referenceId}`;
        jeByRefKey.set(key, je);

        let jeDr = 0n;
        let jeCr = 0n;
        for (const line of je.lines) {
          const d = decimalStringToPaise(line.debit.toString());
          const c = decimalStringToPaise(line.credit.toString());
          jeDr += d;
          jeCr += c;
          const accAgg = drCrByAccId.get(line.financialAccountId) ?? { dr: 0n, cr: 0n };
          accAgg.dr += d;
          accAgg.cr += c;
          drCrByAccId.set(line.financialAccountId, accAgg);
        }

        if (jeDr !== jeCr) {
          journalsBalanced = false;
          discrepancies.push({
            checkType: 'JOURNAL_BALANCE',
            accountIdentifier: je.entryNumber,
            expectedBalance: paiseToDecimalString(jeDr),
            actualBalance: paiseToDecimalString(jeCr),
            difference: paiseToDecimalString(jeCr - jeDr),
            sourceRecords: [je.entryNumber, key],
            status: 'MISMATCH',
            resolutionReference: null,
          });
        }

        // Orphan Journal Entry check (JE pointing to missing source transaction)
        const sourceExists =
          (je.referenceType === 'SAVINGS_TRANSACTION' && savTxById.has(je.referenceId)) ||
          (je.referenceType === 'FINANCIAL_ADJUSTMENT' && adjById.has(je.referenceId)) ||
          (je.referenceType === 'LOAN_DISBURSEMENT' && disbById.has(je.referenceId)) ||
          (je.referenceType === 'LOAN_REPAYMENT' && repById.has(je.referenceId));
        if (!sourceExists) {
          journalsBalanced = false;
          discrepancies.push({
            checkType: 'ORPHAN_JOURNAL',
            accountIdentifier: je.entryNumber,
            expectedBalance: '0.00',
            actualBalance: paiseToDecimalString(jeDr),
            difference: paiseToDecimalString(jeDr),
            sourceRecords: [je.entryNumber, key],
            status: 'ORPHAN_JOURNAL',
            resolutionReference: null,
          });
        }
      }

      // Check every DEPOSIT savings_transaction against GL
      for (const st of savingsTransactions) {
        if (st.transactionType !== 'DEPOSIT') continue;
        const je = jeByRefKey.get(`SAVINGS_TRANSACTION:${st.id}`);
        if (!je) {
          const amtPaise = decimalStringToPaise(st.amount.toString());
          const amtStr = paiseToDecimalString(amtPaise);
          discrepancies.push({
            checkType: 'MISSING_JOURNAL',
            accountIdentifier: '2001-SAVINGS',
            expectedBalance: amtStr,
            actualBalance: '0.00',
            difference: paiseToDecimalString(-amtPaise),
            sourceRecords: [st.transactionNumber, st.transactionReference],
            status: 'MISSING_JOURNAL',
            resolutionReference: 'HISTORICAL-SEED-GAP',
          });
          continue;
        }
        const expectedAmt = decimalStringToPaise(st.amount.toString());
        const expectedDrCode = st.paymentMethod === 'CASH' ? '1001-CASH' : '1002-BANK';
        const hasCorrectDr = je.lines.some(
          (l) =>
            l.financialAccount.code === expectedDrCode &&
            decimalStringToPaise(l.debit.toString()) === expectedAmt,
        );
        const hasCorrectCr = je.lines.some(
          (l) =>
            l.financialAccount.code === '2001-SAVINGS' &&
            decimalStringToPaise(l.credit.toString()) === expectedAmt,
        );
        if (!hasCorrectDr || !hasCorrectCr) {
          accountClassificationValid = false;
          discrepancies.push({
            checkType: 'MISCLASSIFIED_ACCOUNT',
            accountIdentifier: je.entryNumber,
            expectedBalance: `${expectedDrCode} DR / 2001-SAVINGS CR (${st.amount.toString()})`,
            actualBalance: je.lines
              .map((l) => `${l.financialAccount.code} DR:${l.debit.toString()} CR:${l.credit.toString()}`)
              .join(' | '),
            difference: 'ACCOUNT_MAPPING_MISMATCH',
            sourceRecords: [je.entryNumber, st.transactionNumber],
            status: 'MISCLASSIFIED_ACCOUNT',
            resolutionReference: null,
          });
        }
      }

      // Check every POSTED adjustment against GL
      for (const adj of adjustments) {
        if (adj.status !== 'POSTED') continue;
        const je = jeByRefKey.get(`FINANCIAL_ADJUSTMENT:${adj.id}`);
        if (!je) {
          const adjPaise = decimalStringToPaise(adj.amount.toString());
          discrepancies.push({
            checkType: 'MISSING_JOURNAL',
            accountIdentifier: '2001-SAVINGS',
            expectedBalance: paiseToDecimalString(adjPaise),
            actualBalance: '0.00',
            difference: paiseToDecimalString(-adjPaise),
            sourceRecords: [adj.adjustmentNumber, adj.originalTransaction.transactionNumber],
            status: 'MISSING_JOURNAL',
            resolutionReference: 'PRE-PHASE4B-ADJUSTMENT-GAP',
          });
        }
      }

      // Check every loan disbursement against GL & external vs internal funding classification
      for (const disb of loanDisbursements) {
        const je = jeByRefKey.get(`LOAN_DISBURSEMENT:${disb.id}`);
        if (!je) {
          const disbPaise = decimalStringToPaise(disb.amount.toString());
          discrepancies.push({
            checkType: 'MISSING_JOURNAL',
            accountIdentifier: '1101-LOANS',
            expectedBalance: paiseToDecimalString(disbPaise),
            actualBalance: '0.00',
            difference: paiseToDecimalString(-disbPaise),
            sourceRecords: [disb.disbursementRef, disb.loanAccount.loanNumber],
            status: 'MISSING_JOURNAL',
            resolutionReference: 'HISTORICAL-LOAN-SEED-GAP',
          });
          continue;
        }
        const expectedCreditCode =
          disb.loanAccount.lenderCategory === 'INTERNAL_SHG'
            ? disb.mode === 'INTERNAL_CASH'
              ? '1001-CASH'
              : '1002-BANK'
            : '2101-EXT-LOANS';
        const expectedAmt = decimalStringToPaise(disb.amount.toString());
        const hasExpectedCr = je.lines.some(
          (l) =>
            l.financialAccount.code === expectedCreditCode &&
            decimalStringToPaise(l.credit.toString()) === expectedAmt,
        );
        if (!hasExpectedCr) {
          accountClassificationValid = false;
          discrepancies.push({
            checkType: 'MISCLASSIFIED_ACCOUNT',
            accountIdentifier: je.entryNumber,
            expectedBalance: `${expectedCreditCode} CR ${disb.amount.toString()}`,
            actualBalance: je.lines
              .map((l) => `${l.financialAccount.code} CR:${l.credit.toString()}`)
              .join(' | '),
            difference: 'EXTERNAL_LOAN_SOURCE_MISMATCH',
            sourceRecords: [je.entryNumber, disb.disbursementRef, disb.loanAccount.loanNumber],
            status: 'MISCLASSIFIED_ACCOUNT',
            resolutionReference: null,
          });
        }
      }

      // Check every loan repayment against GL & fee vs interest segregation
      for (const rep of loanRepayments) {
        const je = jeByRefKey.get(`LOAN_REPAYMENT:${rep.id}`);
        if (!je) {
          const repPaise = decimalStringToPaise(rep.totalAmount.toString());
          discrepancies.push({
            checkType: 'MISSING_JOURNAL',
            accountIdentifier: '1101-LOANS',
            expectedBalance: paiseToDecimalString(repPaise),
            actualBalance: '0.00',
            difference: paiseToDecimalString(-repPaise),
            sourceRecords: [rep.repaymentNumber, rep.loanAccount.loanNumber],
            status: 'MISSING_JOURNAL',
            resolutionReference: 'HISTORICAL-LOAN-SEED-GAP',
          });
          continue;
        }
        const feePaise = decimalStringToPaise(rep.feeAllocated.toString());
        if (feePaise > 0n) {
          const hasFeeAccLine = je.lines.some(
            (l) =>
              l.financialAccount.code === '4002-FEES' &&
              decimalStringToPaise(l.credit.toString()) === feePaise,
          );
          if (!hasFeeAccLine) {
            accountClassificationValid = false;
            discrepancies.push({
              checkType: 'MISCLASSIFIED_ACCOUNT',
              accountIdentifier: je.entryNumber,
              expectedBalance: `4002-FEES CR ${rep.feeAllocated.toString()}`,
              actualBalance: je.lines
                .map((l) => `${l.financialAccount.code} CR:${l.credit.toString()}`)
                .join(' | '),
              difference: paiseToDecimalString(feePaise),
              sourceRecords: [je.entryNumber, rep.repaymentNumber],
              status: 'MISCLASSIFIED_ACCOUNT',
              resolutionReference: null,
            });
          }
        }
      }

      // Financial account cached balance vs derived GL total
      for (const fa of financialAccounts) {
        const sums = drCrByAccId.get(fa.id) ?? { dr: 0n, cr: 0n };
        const expectedGlBal = computeNormalBalanceDeltaPaise(fa.accountType, sums.dr, sums.cr);
        const cachedBal = decimalStringToPaise(fa.balance.toString());
        const diff = cachedBal - expectedGlBal;
        const matched = diff === 0n;
        if (!matched) {
          financialAccountBalancesSynchronized = false;
        }
        const item: LedgerAuditDiscrepancy = {
          checkType: 'FINANCIAL_ACCOUNT_PARITY',
          accountIdentifier: fa.code,
          expectedBalance: paiseToDecimalString(expectedGlBal),
          actualBalance: paiseToDecimalString(cachedBal),
          difference: paiseToDecimalString(diff),
          sourceRecords: [`financial_account:${fa.code}`],
          status: matched ? 'MATCHED' : 'MISMATCH',
          resolutionReference: null,
        };
        financialAccountAudit.push(item);
        if (!matched) {
          discrepancies.push(item);
        }
      }
    }

    // ------------------------------------------------------------------------
    // CHECK 5: Payment confirmations vs savings collections
    // ------------------------------------------------------------------------
    const payByRef = new Map(payments.map((p) => [p.paymentReference, p]));
    let paymentSettlementConsistent = true;
    for (const st of savingsTransactions) {
      if (st.transactionType !== 'DEPOSIT') continue;
      if (!['UPI', 'BANK_TRANSFER'].includes(st.paymentMethod)) continue;
      const linked = payByRef.get(st.transactionReference);
      if (linked && ['FAILED', 'AMOUNT_MISMATCH'].includes(linked.paymentStatus)) {
        paymentSettlementConsistent = false;
        discrepancies.push({
          checkType: 'PAYMENT_SETTLEMENT_PARITY',
          accountIdentifier: st.transactionNumber,
          expectedBalance: '0.00',
          actualBalance: st.amount.toString(),
          difference: st.amount.toString(),
          sourceRecords: [st.transactionNumber, linked.paymentNumber, linked.paymentStatus],
          status: 'MISMATCH',
          resolutionReference: openExcByRef.get(linked.paymentReference) ?? null,
        });
      } else if (st.verificationStatus === 'PENDING') {
        paymentSettlementConsistent = false;
        const linkedConfirmed = linked?.paymentStatus === 'CONFIRMED';
        discrepancies.push({
          checkType: 'PAYMENT_SETTLEMENT_PARITY',
          accountIdentifier: st.transactionNumber,
          expectedBalance: linkedConfirmed ? 'VERIFIED' : 'ESCROW_HOLD (POLICY-B)',
          actualBalance: `CREDITED_WHILE_PENDING (${st.amount.toString()})`,
          difference: st.amount.toString(),
          sourceRecords: [
            st.transactionNumber,
            st.transactionReference,
            ...(linked ? [linked.paymentNumber, linked.paymentStatus] : []),
          ],
          status: linkedConfirmed ? 'MISMATCH' : 'POLICY_PENDING',
          resolutionReference: linked ? openExcByRef.get(linked.paymentReference) ?? null : null,
        });
      }
    }

    // ------------------------------------------------------------------------
    // CHECK 6: Reversal records vs original transactions
    // ------------------------------------------------------------------------
    const revTxByOrigRemark = new Set(
      savingsTransactions.filter((t) => t.transactionType === 'REVERSAL').map((t) => t.transactionReference),
    );
    const revAdjByOrigId = new Map<number, (typeof adjustments)[number]>();
    let reversalsComplete = true;

    for (const adj of adjustments) {
      if (adj.adjustmentType !== 'REVERSAL' || adj.status !== 'POSTED') continue;
      revAdjByOrigId.set(adj.originalTransactionId, adj);
      const origTx = savingsTransactions.find((t) => t.id === adj.originalTransactionId);
      if (!origTx || !origTx.isReversed) {
        reversalsComplete = false;
        discrepancies.push({
          checkType: 'REVERSAL_PARITY',
          accountIdentifier: adj.adjustmentNumber,
          expectedBalance: 'ORIGINAL_IS_REVERSED=true',
          actualBalance: `ORIGINAL_IS_REVERSED=${String(origTx?.isReversed ?? 'MISSING')}`,
          difference: adj.amount.toString(),
          sourceRecords: [adj.adjustmentNumber, `savings_tx:${adj.originalTransactionId}`],
          status: 'MISMATCH',
          resolutionReference: null,
        });
      }
    }

    for (const st of savingsTransactions) {
      if (st.isReversed && !revAdjByOrigId.has(st.id)) {
        reversalsComplete = false;
        discrepancies.push({
          checkType: 'REVERSAL_PARITY',
          accountIdentifier: st.transactionNumber,
          expectedBalance: 'POSTED_REVERSAL_ADJUSTMENT',
          actualBalance: 'MISSING_ADJUSTMENT_RECORD',
          difference: st.amount.toString(),
          sourceRecords: [st.transactionNumber],
          status: 'MISMATCH',
          resolutionReference: null,
        });
      }
    }
    void revTxByOrigRemark;

    const byStatus: Record<string, number> = {};
    for (const d of discrepancies) {
      byStatus[d.status] = (byStatus[d.status] ?? 0) + 1;
    }

    // Distinct breakdown of Pending vs Confirmed vs Failed vs Reversed vs Available Funds (without altering Policy B behavior)
    let pendingCount = 0;
    let pendingPaise = 0n;
    let confirmedCount = 0;
    let confirmedPaise = 0n;
    let failedCount = 0;
    let failedPaise = 0n;
    let reversedCount = 0;
    let reversedPaise = 0n;
    let netCorrectionsPaise = 0n;

    for (const st of savingsTransactions) {
      const amtPaise = decimalStringToPaise(st.amount.toString());
      if (st.transactionType === 'REVERSAL') {
        reversedCount++;
        reversedPaise += amtPaise < 0n ? -amtPaise : amtPaise;
        continue;
      }
      if (st.transactionType === 'CORRECTION_CREDIT' || st.transactionType === 'CORRECTION_DEBIT') {
        netCorrectionsPaise += amtPaise;
        continue;
      }
      if (st.transactionType === 'DEPOSIT') {
        const linked = payByRef.get(st.transactionReference);
        if (linked && ['FAILED', 'AMOUNT_MISMATCH'].includes(linked.paymentStatus)) {
          failedCount++;
          failedPaise += amtPaise;
        } else if (st.verificationStatus !== 'VERIFIED') {
          pendingCount++;
          pendingPaise += amtPaise;
        } else {
          confirmedCount++;
          confirmedPaise += amtPaise;
        }
      }
    }
    const rawAvailable = confirmedPaise - reversedPaise + netCorrectionsPaise;
    const collectionsBreakdown: CollectionsClassificationBreakdown = {
      pendingCollections: { count: pendingCount, amount: paiseToDecimalString(pendingPaise) },
      confirmedCollections: { count: confirmedCount, amount: paiseToDecimalString(confirmedPaise) },
      failedCollections: { count: failedCount, amount: paiseToDecimalString(failedPaise) },
      reversedCollections: { count: reversedCount, amount: paiseToDecimalString(reversedPaise) },
      availableFunds: paiseToDecimalString(rawAvailable >= 0n ? rawAvailable : 0n),
    };

    const normalizeItem = (d: LedgerAuditDiscrepancy): LedgerAuditDiscrepancy => ({
      ...d,
      sourceRecord: d.sourceRecords[0] ?? d.accountIdentifier,
      account: d.accountIdentifier,
      expectedAmount: d.expectedBalance,
      actualAmount: d.actualBalance,
    });

    return {
      executedAt: new Date().toISOString(),
      scope: { statewide: isStatewide && !shgId, shgId: shgId ?? null },
      readOnlyNonMutating: true,
      summary: {
        journalsBalanced,
        accountClassificationValid,
        subledgerBalancesConsistent,
        financialAccountBalancesSynchronized,
        paymentSettlementConsistent,
        reversalsComplete,
        totalDiscrepancies: discrepancies.length,
        byStatus,
      },
      collectionsBreakdown,
      financialAccountAudit: financialAccountAudit.map(normalizeItem),
      discrepancies: discrepancies.map(normalizeItem),
    };
  }
}
