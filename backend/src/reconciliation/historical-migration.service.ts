import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as crypto from 'node:crypto';
import { decimalStringToPaise, paiseToDecimalString } from '../../contracts/shared-types';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext } from '../common/services/geography-scope.service';
import {
  computeNormalBalanceDeltaPaise,
  LedgerService,
  postBalancedJournalEntry,
  STANDARD_COA,
} from '../common/services/ledger.service';

export type MigrationCandidateEligibility =
  | 'ELIGIBLE'
  | 'INELIGIBLE_PENDING_OR_FAILED'
  | 'AMBIGUOUS_RECORD'
  | 'DUPLICATE_ALREADY_POSTED';

export interface HistoricalJournalLineSpec {
  accountCode: string;
  debit: string;
  credit: string;
  memo: string;
}

export interface ProposedHistoricalJournalEntry {
  discrepancyId: string;
  sourceType: 'SAVINGS_TRANSACTION' | 'FINANCIAL_ADJUSTMENT' | 'LOAN_DISBURSEMENT' | 'LOAN_REPAYMENT';
  sourceId: number;
  sourceNumber: string;
  sourceReference: string;
  shgId: number;
  memberId: number | null;
  entryNumber: string;
  entryDate: string;
  narration: string;
  eligibility: MigrationCandidateEligibility;
  reason: string;
  amount: string;
  lines: HistoricalJournalLineSpec[];
}

export interface AccountBalanceReconstructionRow {
  accountCode: string;
  accountType: string;
  existingCachedBalance: string;
  currentJournalBalance: string;
  migrationDelta: string;
  projectedPostMigrationJournalBalance: string;
  subledgerDerivedBalance: string | null;
  varianceBeforeMigration: string | null;
  varianceAfterMigration: string | null;
}

export interface HistoricalDryRunManifest {
  generatedAt: string;
  dryRunOnly: true;
  databaseWriteExecuted: false;
  manifestHash: string;
  summary: {
    totalMissingRecordsScanned: number;
    eligibleCount: number;
    ineligibleCount: number;
    ambiguousCount: number;
    duplicateCount: number;
    eligibleByType: {
      savingsDeposits: { count: number; totalAmount: string };
      savingsAdjustments: { count: number; totalAmount: string };
      loanDisbursements: { count: number; totalAmount: string };
      loanRepayments: { count: number; totalAmount: string };
    };
    totalProposedDebit: string;
    totalProposedCredit: string;
    isBatchBalanced: boolean;
  };
  balanceReconstructionComparison: AccountBalanceReconstructionRow[];
  entries: ProposedHistoricalJournalEntry[];
}

export interface ApplyHistoricalMigrationRequest {
  approved: boolean;
  approvalReference: string;
  expectedManifestHash: string;
  allowInLiveEnv?: boolean;
  requestId?: string;
}

@Injectable()
export class HistoricalMigrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Generates a complete deterministic, read-only dry-run reconstruction manifest.
   * Performs ZERO database writes.
   */
  async generateDryRunManifest(): Promise<HistoricalDryRunManifest> {
    const [
      deposits,
      adjustments,
      disbursements,
      repayments,
      payments,
      journalEntries,
      financialAccounts,
      savingsAccounts,
      loanAccounts,
      reversalTxs,
    ] = await Promise.all([
      this.prisma.savingsTransaction.findMany({
        where: { transactionType: 'DEPOSIT' },
        orderBy: { id: 'asc' },
      }),
      this.prisma.financialAdjustment.findMany({
        where: { status: 'POSTED' },
        include: { originalTransaction: true },
        orderBy: { id: 'asc' },
      }),
      this.prisma.loanDisbursement.findMany({
        include: { loanAccount: true },
        orderBy: { id: 'asc' },
      }),
      this.prisma.loanRepayment.findMany({
        include: { loanAccount: true },
        orderBy: { id: 'asc' },
      }),
      this.prisma.payment.findMany({ orderBy: { id: 'asc' } }),
      this.prisma.journalEntry.findMany({
        include: { lines: { include: { financialAccount: true } } },
        orderBy: { id: 'asc' },
      }),
      this.prisma.financialAccount.findMany({ orderBy: { code: 'asc' } }),
      this.prisma.savingsAccount.findMany({ orderBy: { id: 'asc' } }),
      this.prisma.loanAccount.findMany({ orderBy: { id: 'asc' } }),
      this.prisma.savingsTransaction.findMany({
        where: { transactionType: 'REVERSAL' },
        orderBy: { id: 'asc' },
      }),
    ]);

    const jeByRefKey = new Set(journalEntries.map((je) => `${je.referenceType}:${je.referenceId}`));
    const jeByEntryNumber = new Set(journalEntries.map((je) => je.entryNumber));
    const payByRef = new Map(payments.map((p) => [p.paymentReference, p]));
    const revByOrigId = new Map<number, (typeof reversalTxs)[number]>();
    for (const r of reversalTxs) {
      const m = /^ADJ-REF-(\d+)-/.exec(r.transactionReference);
      if (m) {
        revByOrigId.set(Number(m[1]), r);
      }
    }

    const findCrossRefDuplicate = (sourceNumber: string, expectedEntryNum: string): boolean => {
      if (jeByEntryNumber.has(expectedEntryNum)) return true;
      return journalEntries.some((je) => je.narration.includes(sourceNumber));
    };

    const entries: ProposedHistoricalJournalEntry[] = [];
    let savDepCount = 0;
    let savDepPaise = 0n;
    let adjCount = 0;
    let adjPaise = 0n;
    let disbCount = 0;
    let disbPaise = 0n;
    let repCount = 0;
    let repPaise = 0n;

    // 1. Missing Savings Deposit JEs
    for (const st of deposits) {
      if (jeByRefKey.has(`SAVINGS_TRANSACTION:${st.id}`)) continue;
      const entryNumber = `JE-HIST-SAV-${st.id}`;
      const amtPaise = decimalStringToPaise(st.amount.toString());
      const amtStr = paiseToDecimalString(amtPaise);
      const linkedPay = payByRef.get(st.transactionReference);

      let eligibility: MigrationCandidateEligibility = 'ELIGIBLE';
      let reason = 'Verified historical savings deposit missing seeded GL entry';

      if (findCrossRefDuplicate(st.transactionNumber, entryNumber)) {
        eligibility = 'DUPLICATE_ALREADY_POSTED';
        reason = `Journal entry matching ${st.transactionNumber} or ${entryNumber} already exists`;
      } else if (
        st.verificationStatus !== 'VERIFIED' ||
        (linkedPay && linkedPay.paymentStatus !== 'CONFIRMED' && linkedPay.paymentStatus !== 'CASH_RECORDED')
      ) {
        eligibility = 'INELIGIBLE_PENDING_OR_FAILED';
        reason = `Unsettled payment/verification status (${st.verificationStatus}/${linkedPay?.paymentStatus ?? 'NONE'}) — excluded from settled cash GL`;
      }

      const debitCode = st.paymentMethod === 'CASH' ? '1001-CASH' : '1002-BANK';
      if (eligibility === 'ELIGIBLE') {
        savDepCount++;
        savDepPaise += amtPaise;
      }

      entries.push({
        discrepancyId: `DISC-SAV-${st.id}`,
        sourceType: 'SAVINGS_TRANSACTION',
        sourceId: st.id,
        sourceNumber: st.transactionNumber,
        sourceReference: st.transactionReference,
        shgId: st.shgId,
        memberId: st.memberId,
        entryNumber,
        entryDate: st.transactionDate.toISOString(),
        narration: `[Phase 4E Reconstruction] Savings deposit ${st.transactionNumber} (${st.paymentMethod})`,
        eligibility,
        reason,
        amount: amtStr,
        lines: [
          {
            accountCode: debitCode,
            debit: amtStr,
            credit: '0.00',
            memo: `Historical ${st.paymentMethod} savings receipt`,
          },
          {
            accountCode: '2001-SAVINGS',
            debit: '0.00',
            credit: amtStr,
            memo: 'Member savings liability',
          },
        ],
      });
    }

    // 2. Missing Savings Reversal / Adjustment JEs
    for (const adj of adjustments) {
      if (jeByRefKey.has(`FINANCIAL_ADJUSTMENT:${adj.id}`)) continue;
      const orig = adj.originalTransaction;
      const entryNumber = `JE-HIST-ADJ-${adj.id}`;
      const amtPaise = decimalStringToPaise(adj.amount.toString());
      const amtStr = paiseToDecimalString(amtPaise);
      const revTx = revByOrigId.get(orig.id);

      let eligibility: MigrationCandidateEligibility = 'ELIGIBLE';
      let reason = 'Posted historical reversal/adjustment missing GL entry';

      if (findCrossRefDuplicate(adj.adjustmentNumber, entryNumber)) {
        eligibility = 'DUPLICATE_ALREADY_POSTED';
        reason = `Journal entry matching ${adj.adjustmentNumber} or ${entryNumber} already exists`;
      } else if (orig.paymentMethod === 'ADJUSTMENT') {
        eligibility = 'AMBIGUOUS_RECORD';
        reason = 'Original transaction is itself an ADJUSTMENT without explicit cash/bank leg';
      } else if (adj.adjustmentType === 'REVERSAL' && (!orig.isReversed || !revTx)) {
        eligibility = 'AMBIGUOUS_RECORD';
        reason = 'Incomplete reversal pair (missing isReversed flag or compensating SavingsTransaction)';
      }

      const cashOrBankCode = orig.paymentMethod === 'CASH' ? '1001-CASH' : '1002-BANK';
      const isDebit = adj.adjustmentType === 'REVERSAL' || adj.adjustmentType === 'CORRECTION_DEBIT';
      if (eligibility === 'ELIGIBLE') {
        adjCount++;
        adjPaise += amtPaise;
      }

      entries.push({
        discrepancyId: `DISC-ADJ-${adj.id}`,
        sourceType: 'FINANCIAL_ADJUSTMENT',
        sourceId: adj.id,
        sourceNumber: adj.adjustmentNumber,
        sourceReference: revTx?.transactionReference ?? orig.transactionReference,
        shgId: orig.shgId,
        memberId: orig.memberId,
        entryNumber,
        entryDate: adj.createdAt.toISOString(),
        narration: `[Phase 4E Reconstruction] ${adj.adjustmentType} ${adj.adjustmentNumber} reversing ${orig.transactionNumber}`,
        eligibility,
        reason,
        amount: amtStr,
        lines: [
          {
            accountCode: '2001-SAVINGS',
            debit: isDebit ? amtStr : '0.00',
            credit: isDebit ? '0.00' : amtStr,
            memo: `${adj.adjustmentType} savings liability adjustment`,
          },
          {
            accountCode: cashOrBankCode,
            debit: isDebit ? '0.00' : amtStr,
            credit: isDebit ? amtStr : '0.00',
            memo: `${adj.adjustmentType} cash/bank offset (${orig.paymentMethod})`,
          },
        ],
      });
    }

    // 3. Missing Loan Disbursement JEs
    for (const disb of disbursements) {
      if (jeByRefKey.has(`LOAN_DISBURSEMENT:${disb.id}`)) continue;
      const loan = disb.loanAccount;
      const entryNumber = `JE-HIST-DISB-${disb.id}`;
      const amtPaise = decimalStringToPaise(disb.amount.toString());
      const amtStr = paiseToDecimalString(amtPaise);

      let eligibility: MigrationCandidateEligibility = 'ELIGIBLE';
      let reason = `Disbursed ${loan.lenderCategory} loan missing GL origination entry`;

      if (findCrossRefDuplicate(disb.disbursementRef, entryNumber)) {
        eligibility = 'DUPLICATE_ALREADY_POSTED';
        reason = `Journal entry matching ${disb.disbursementRef} or ${entryNumber} already exists`;
      } else if (!['ACTIVE', 'OVERDUE', 'CLOSED'].includes(loan.status) || amtPaise <= 0n) {
        eligibility = 'AMBIGUOUS_RECORD';
        reason = `Disbursement linked to unexpected loan status (${loan.status})`;
      }

      const isInternal = loan.lenderCategory === 'INTERNAL_SHG';
      const creditCode = isInternal
        ? disb.mode === 'INTERNAL_CASH'
          ? '1001-CASH'
          : '1002-BANK'
        : '2101-EXT-LOANS';

      if (eligibility === 'ELIGIBLE') {
        disbCount++;
        disbPaise += amtPaise;
      }

      entries.push({
        discrepancyId: `DISC-DISB-${disb.id}`,
        sourceType: 'LOAN_DISBURSEMENT',
        sourceId: disb.id,
        sourceNumber: disb.disbursementRef,
        sourceReference: loan.loanNumber,
        shgId: loan.shgId,
        memberId: loan.memberId,
        entryNumber,
        entryDate: disb.disbursementDate.toISOString(),
        narration: `[Phase 4E Reconstruction] Loan disbursement ${loan.loanNumber} (${loan.lenderCategory}/${disb.mode})`,
        eligibility,
        reason,
        amount: amtStr,
        lines: [
          {
            accountCode: '1101-LOANS',
            debit: amtStr,
            credit: '0.00',
            memo: 'Member loan receivable origination',
          },
          {
            accountCode: creditCode,
            debit: '0.00',
            credit: amtStr,
            memo: isInternal ? `Internal corpus ${disb.mode}` : `External lender payable (${loan.lenderCategory})`,
          },
        ],
      });
    }

    // 4. Missing Loan Repayment JEs
    for (const rep of repayments) {
      if (jeByRefKey.has(`LOAN_REPAYMENT:${rep.id}`)) continue;
      const loan = rep.loanAccount;
      const entryNumber = `JE-HIST-REP-${rep.id}`;
      const totPaise = decimalStringToPaise(rep.totalAmount.toString());
      const prinPaise = decimalStringToPaise(rep.principalAllocated.toString());
      const intPaise = decimalStringToPaise(rep.interestAllocated.toString());
      const feePaise = decimalStringToPaise(rep.feeAllocated.toString());
      const linkedPay = payByRef.get(rep.paymentReference);

      let eligibility: MigrationCandidateEligibility = 'ELIGIBLE';
      let reason = 'Loan EMI repayment missing double-entry GL posting';

      if (findCrossRefDuplicate(rep.repaymentNumber, entryNumber)) {
        eligibility = 'DUPLICATE_ALREADY_POSTED';
        reason = `Journal entry matching ${rep.repaymentNumber} or ${entryNumber} already exists`;
      } else if (totPaise <= 0n || totPaise !== prinPaise + intPaise + feePaise) {
        eligibility = 'AMBIGUOUS_RECORD';
        reason = `Allocation mismatch: total=${rep.totalAmount} vs sum=${paiseToDecimalString(prinPaise + intPaise + feePaise)}`;
      } else if (linkedPay && linkedPay.paymentStatus !== 'CONFIRMED' && linkedPay.paymentStatus !== 'CASH_RECORDED') {
        eligibility = 'INELIGIBLE_PENDING_OR_FAILED';
        reason = `Linked payment ${linkedPay.paymentNumber} has unsettled status ${linkedPay.paymentStatus}`;
      }

      const debitCode = rep.paymentMethod === 'CASH' ? '1001-CASH' : '1002-BANK';
      const lines: HistoricalJournalLineSpec[] = [
        {
          accountCode: debitCode,
          debit: paiseToDecimalString(totPaise),
          credit: '0.00',
          memo: `${rep.paymentMethod} EMI collection`,
        },
      ];
      if (prinPaise > 0n) {
        lines.push({
          accountCode: '1101-LOANS',
          debit: '0.00',
          credit: paiseToDecimalString(prinPaise),
          memo: 'Principal recovered',
        });
      }
      if (intPaise > 0n) {
        lines.push({
          accountCode: '4001-INT',
          debit: '0.00',
          credit: paiseToDecimalString(intPaise),
          memo: 'Interest income',
        });
      }
      if (feePaise > 0n) {
        lines.push({
          accountCode: '4002-FEES',
          debit: '0.00',
          credit: paiseToDecimalString(feePaise),
          memo: 'Fee income',
        });
      }

      if (eligibility === 'ELIGIBLE') {
        repCount++;
        repPaise += totPaise;
      }

      entries.push({
        discrepancyId: `DISC-REP-${rep.id}`,
        sourceType: 'LOAN_REPAYMENT',
        sourceId: rep.id,
        sourceNumber: rep.repaymentNumber,
        sourceReference: rep.paymentReference,
        shgId: loan.shgId,
        memberId: loan.memberId,
        entryNumber,
        entryDate: rep.repaymentDate.toISOString(),
        narration: `[Phase 4E Reconstruction] Loan repayment ${rep.repaymentNumber} on ${loan.loanNumber} (${rep.paymentMethod})`,
        eligibility,
        reason,
        amount: paiseToDecimalString(totPaise),
        lines,
      });
    }

    // 5. Totals & Balance Reconstruction Comparison
    const eligibleEntries = entries.filter((e) => e.eligibility === 'ELIGIBLE');
    let totalProposedDebit = 0n;
    let totalProposedCredit = 0n;
    const proposedDeltaByCode = new Map<string, bigint>();

    for (const e of eligibleEntries) {
      for (const l of e.lines) {
        const dr = decimalStringToPaise(l.debit);
        const cr = decimalStringToPaise(l.credit);
        totalProposedDebit += dr;
        totalProposedCredit += cr;
        const spec = STANDARD_COA[l.accountCode];
        const accType = spec?.accountType ?? 'ASSET';
        const delta = computeNormalBalanceDeltaPaise(accType, dr, cr);
        proposedDeltaByCode.set(l.accountCode, (proposedDeltaByCode.get(l.accountCode) ?? 0n) + delta);
      }
    }

    // Current GL derived balances per account
    const glDrCrByCode = new Map<string, { dr: bigint; cr: bigint }>();
    for (const je of journalEntries) {
      for (const l of je.lines) {
        const cur = glDrCrByCode.get(l.financialAccount.code) ?? { dr: 0n, cr: 0n };
        cur.dr += decimalStringToPaise(l.debit.toString());
        cur.cr += decimalStringToPaise(l.credit.toString());
        glDrCrByCode.set(l.financialAccount.code, cur);
      }
    }

    // Subledger derived benchmarks for key control accounts
    const subledgerSavingsTotal = savingsAccounts
      .filter((s) => s.accountScope === 'MEMBER')
      .reduce((sum, s) => sum + decimalStringToPaise(s.currentBalance.toString()), 0n);

    const activeLoans = loanAccounts.filter((l) => ['ACTIVE', 'OVERDUE', 'CLOSED'].includes(l.status));
    const subledgerOutstandingLoans = activeLoans.reduce(
      (sum, l) => sum + decimalStringToPaise(l.outstandingPrincipal.toString()),
      0n,
    );
    const subledgerExtLoansPayable = activeLoans
      .filter((l) => l.lenderCategory !== 'INTERNAL_SHG')
      .reduce((sum, l) => sum + decimalStringToPaise(l.disbursedPrincipal.toString()), 0n);
    const subledgerInterestEarned = activeLoans.reduce(
      (sum, l) => sum + decimalStringToPaise(l.totalRepaidInterest.toString()),
      0n,
    );

    const subledgerBenchmarkByCode: Record<string, bigint | undefined> = {
      '2001-SAVINGS': subledgerSavingsTotal,
      '1101-LOANS': subledgerOutstandingLoans,
      '2101-EXT-LOANS': subledgerExtLoansPayable,
      '4001-INT': subledgerInterestEarned,
    };

    const cachedByCode = new Map(
      financialAccounts.map((a) => [a.code, decimalStringToPaise(a.balance.toString())]),
    );

    const balanceReconstructionComparison: AccountBalanceReconstructionRow[] = Object.values(STANDARD_COA).map(
      (spec) => {
        const drCr = glDrCrByCode.get(spec.code) ?? { dr: 0n, cr: 0n };
        const curGl = computeNormalBalanceDeltaPaise(spec.accountType, drCr.dr, drCr.cr);
        const migDelta = proposedDeltaByCode.get(spec.code) ?? 0n;
        const projGl = curGl + migDelta;
        const cached = cachedByCode.get(spec.code) ?? 0n;
        const subBenchmark = subledgerBenchmarkByCode[spec.code];

        return {
          accountCode: spec.code,
          accountType: spec.accountType,
          existingCachedBalance: paiseToDecimalString(cached),
          currentJournalBalance: paiseToDecimalString(curGl),
          migrationDelta: paiseToDecimalString(migDelta),
          projectedPostMigrationJournalBalance: paiseToDecimalString(projGl),
          subledgerDerivedBalance: subBenchmark !== undefined ? paiseToDecimalString(subBenchmark) : null,
          varianceBeforeMigration:
            subBenchmark !== undefined ? paiseToDecimalString(curGl - subBenchmark) : null,
          varianceAfterMigration:
            subBenchmark !== undefined ? paiseToDecimalString(projGl - subBenchmark) : null,
        };
      },
    );

    const canonicalPayload = JSON.stringify(
      eligibleEntries.map((e) => ({
        entryNumber: e.entryNumber,
        sourceType: e.sourceType,
        sourceId: e.sourceId,
        lines: e.lines,
      })),
    );
    const manifestHash = crypto.createHash('sha256').update(canonicalPayload).digest('hex');

    return {
      generatedAt: new Date().toISOString(),
      dryRunOnly: true,
      databaseWriteExecuted: false,
      manifestHash,
      summary: {
        totalMissingRecordsScanned: entries.length,
        eligibleCount: eligibleEntries.length,
        ineligibleCount: entries.filter((e) => e.eligibility === 'INELIGIBLE_PENDING_OR_FAILED').length,
        ambiguousCount: entries.filter((e) => e.eligibility === 'AMBIGUOUS_RECORD').length,
        duplicateCount: entries.filter((e) => e.eligibility === 'DUPLICATE_ALREADY_POSTED').length,
        eligibleByType: {
          savingsDeposits: { count: savDepCount, totalAmount: paiseToDecimalString(savDepPaise) },
          savingsAdjustments: { count: adjCount, totalAmount: paiseToDecimalString(adjPaise) },
          loanDisbursements: { count: disbCount, totalAmount: paiseToDecimalString(disbPaise) },
          loanRepayments: { count: repCount, totalAmount: paiseToDecimalString(repPaise) },
        },
        totalProposedDebit: paiseToDecimalString(totalProposedDebit),
        totalProposedCredit: paiseToDecimalString(totalProposedCredit),
        isBatchBalanced: totalProposedDebit === totalProposedCredit,
      },
      balanceReconstructionComparison,
      entries,
    };
  }

  manifestToCsv(manifest: HistoricalDryRunManifest): string {
    const esc = (v: unknown) => {
      let s = String(v ?? '');
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const header =
      'DiscrepancyID,Eligibility,SourceType,SourceID,SourceNumber,SourceReference,SHGId,MemberId,ProposedEntryNumber,EntryDate,Amount,DebitAccounts,CreditAccounts,Reason';
    const lines = manifest.entries.map((e) => {
      const drList = e.lines
        .filter((l) => decimalStringToPaise(l.debit) > 0n)
        .map((l) => `${l.accountCode}:${l.debit}`)
        .join(' | ');
      const crList = e.lines
        .filter((l) => decimalStringToPaise(l.credit) > 0n)
        .map((l) => `${l.accountCode}:${l.credit}`)
        .join(' | ');
      return [
        esc(e.discrepancyId),
        esc(e.eligibility),
        esc(e.sourceType),
        e.sourceId,
        esc(e.sourceNumber),
        esc(e.sourceReference),
        e.shgId,
        e.memberId ?? '',
        esc(e.entryNumber),
        esc(e.entryDate.slice(0, 10)),
        e.amount,
        esc(drList),
        esc(crList),
        esc(e.reason),
      ].join(',');
    });
    return [header, ...lines].join('\n');
  }

  /**
   * Controlled historical journal reconstruction & balance recalculation.
   * Requires explicit authorization, exact expectedManifestHash match, and env flag unless allowInLiveEnv is set explicitly.
   */
  async applyApprovedMigration(
    actor: AuthenticatedContext,
    req: ApplyHistoricalMigrationRequest,
  ) {
    if (!req.allowInLiveEnv && process.env.ALLOW_HISTORICAL_LEDGER_APPLY !== 'true') {
      throw new ForbiddenException(
        'Historical ledger write execution is disabled unless ALLOW_HISTORICAL_LEDGER_APPLY=true in a controlled maintenance window',
      );
    }
    if (req.approved !== true) {
      throw new BadRequestException('Explicit approved=true flag is required before applying historical migration');
    }
    const approvalRef = (req.approvalReference || '').trim();
    if (approvalRef.length < 10) {
      throw new BadRequestException('approvalReference must be at least 10 characters documenting sign-off');
    }

    const manifest = await this.generateDryRunManifest();
    if (manifest.manifestHash !== req.expectedManifestHash) {
      throw new ConflictException(
        `Manifest hash mismatch: expected ${req.expectedManifestHash}, computed ${manifest.manifestHash}`,
      );
    }
    if (manifest.summary.ambiguousCount > 0) {
      throw new ConflictException(
        `Cannot execute migration while ${manifest.summary.ambiguousCount} ambiguous record(s) require manual review`,
      );
    }
    if (!manifest.summary.isBatchBalanced) {
      throw new ConflictException('Proposed migration journal batch is not balanced');
    }

    const eligible = manifest.entries.filter((e) => e.eligibility === 'ELIGIBLE');

    return this.prisma.$transaction(
      async (tx) => {
        let appliedCount = 0;
        let skippedDuplicates = 0;

        for (const entry of eligible) {
          const exists = await tx.journalEntry.findFirst({
            where: {
              OR: [
                { entryNumber: entry.entryNumber },
                { referenceType: entry.sourceType, referenceId: entry.sourceId },
              ],
            },
            select: { id: true },
          });
          if (exists) {
            skippedDuplicates++;
            continue;
          }

          await postBalancedJournalEntry(tx, {
            entryNumber: entry.entryNumber,
            referenceType: entry.sourceType,
            referenceId: entry.sourceId,
            entryDate: new Date(entry.entryDate),
            narration: entry.narration,
            postedByUserId: actor.userId,
            lines: entry.lines.map((l) => ({
              accountCode: l.accountCode,
              debitPaise: decimalStringToPaise(l.debit),
              creditPaise: decimalStringToPaise(l.credit),
              memo: l.memo,
            })),
          });
          appliedCount++;
        }

        const recalculatedAccounts = await this.ledger.recalculateAccountBalancesFromJournal(tx);

        await this.audit.log(
          {
            actorUserId: actor.userId,
            actorUsername: actor.username,
            action: 'HISTORICAL_JOURNAL_RECONSTRUCTION_APPLIED',
            entityType: 'LEDGER_MIGRATION',
            entityId: manifest.manifestHash.slice(0, 16),
            newValues: {
              approvalReference: approvalRef,
              manifestHash: manifest.manifestHash,
              appliedCount,
              skippedDuplicates,
              recalculatedAccounts,
            } as unknown as Prisma.InputJsonValue,
            reason: approvalRef,
            requestId: req.requestId,
          },
          tx,
        );

        return {
          appliedCount,
          skippedDuplicates,
          manifestHash: manifest.manifestHash,
          approvalReference: approvalRef,
          recalculatedAccounts,
        };
      },
      { timeout: 60000 },
    );
  }
}
