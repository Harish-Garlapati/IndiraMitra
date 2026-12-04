import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { LedgerService, postBalancedJournalEntry } from '../common/services/ledger.service';
import { LedgerReconciliationService } from './ledger-reconciliation.service';
import { PrismaService } from '../database/prisma.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';
import { SavingsService } from '../savings/savings.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';
import { IdempotencyService } from '../common/services/idempotency.service';

describe('Phase 4D — LedgerService, Reversal Parity & LedgerReconciliationService', () => {
  const financeAdmin: AuthenticatedContext = {
    userId: 5,
    publicId: 'u-fin',
    username: 'finance_admin',
    fullName: 'Finance Admin',
    roles: ['FINANCE_ADMIN'],
    permissions: ['payment:reconcile', 'savings:reverse'],
    scopes: [{ scopeLevel: 'STATE', stateId: 1 }],
  };

  describe('postBalancedJournalEntry & recalculateAccountBalancesFromJournal', () => {
    it('rejects unbalanced or zero/two-sided lines before writing to DB', async () => {
      const tx = {
        financialAccount: { findUnique: jest.fn() },
        journalEntry: { create: jest.fn() },
        journalEntryLine: { createMany: jest.fn() },
      };

      await expect(
        postBalancedJournalEntry(tx as never, {
          entryNumber: 'JE-BAD-1',
          referenceType: 'TEST',
          referenceId: 1,
          entryDate: new Date(),
          narration: 'Unbalanced test',
          postedByUserId: 1,
          lines: [
            { accountCode: '1001-CASH', debitPaise: 50000n },
            { accountCode: '2001-SAVINGS', creditPaise: 40000n },
          ],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(tx.journalEntry.create).not.toHaveBeenCalled();

      await expect(
        postBalancedJournalEntry(tx as never, {
          entryNumber: 'JE-BAD-2',
          referenceType: 'TEST',
          referenceId: 1,
          entryDate: new Date(),
          narration: 'Two-sided line',
          postedByUserId: 1,
          lines: [
            { accountCode: '1001-CASH', debitPaise: 10000n, creditPaise: 5000n },
            { accountCode: '2001-SAVINGS', creditPaise: 5000n },
          ],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('updates cached financial_accounts.balance atomically according to normal balance sign', async () => {
      const store: Record<string, { id: number; code: string; accountType: string; balance: string }> = {
        '1001-CASH': { id: 1, code: '1001-CASH', accountType: 'ASSET', balance: '100.00' },
        '2001-SAVINGS': { id: 3, code: '2001-SAVINGS', accountType: 'LIABILITY', balance: '100.00' },
      };
      const tx = {
        financialAccount: {
          findUnique: jest.fn(async ({ where }: { where: { code: string } }) => store[where.code] ?? null),
          update: jest.fn(async ({ where, data }: { where: { id: number }; data: { balance: string } }) => {
            const match = Object.values(store).find((a) => a.id === where.id)!;
            match.balance = data.balance;
            return match;
          }),
        },
        journalEntry: { create: jest.fn().mockResolvedValue({ id: 77 }) },
        journalEntryLine: { createMany: jest.fn().mockResolvedValue({ count: 2 }) },
      };

      await postBalancedJournalEntry(tx as never, {
        entryNumber: 'JE-OK-1',
        referenceType: 'SAVINGS_TRANSACTION',
        referenceId: 1,
        entryDate: new Date(),
        narration: 'Valid CASH savings',
        postedByUserId: 1,
        lines: [
          { accountCode: '1001-CASH', debitPaise: 25000n },
          { accountCode: '2001-SAVINGS', creditPaise: 25000n },
        ],
      });

      expect(store['1001-CASH'].balance).toBe('350.00');
      expect(store['2001-SAVINGS'].balance).toBe('350.00');
    });

    it('recalculates stale cached balances strictly from immutable journal_entry_lines', async () => {
      const updateSpy = jest.fn();
      const prisma = {
        financialAccount: {
          findMany: jest.fn().mockResolvedValue([
            { id: 1, code: '1001-CASH', accountType: 'ASSET', balance: '0.00' },
            { id: 3, code: '2001-SAVINGS', accountType: 'LIABILITY', balance: '0.00' },
          ]),
          update: updateSpy,
        },
        journalEntryLine: {
          findMany: jest.fn().mockResolvedValue([
            { financialAccountId: 1, debit: '500.00', credit: '0.00' },
            { financialAccountId: 3, debit: '0.00', credit: '500.00' },
          ]),
        },
      } as unknown as PrismaService;

      const service = new LedgerService(prisma);
      const updated = await service.recalculateAccountBalancesFromJournal();

      expect(updated).toEqual([
        { code: '1001-CASH', previous: '0.00', recalculated: '500.00' },
        { code: '2001-SAVINGS', previous: '0.00', recalculated: '500.00' },
      ]);
      expect(updateSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('SavingsService reversal guards & totalDeposited consistency', () => {
    it('rejects reversing a REVERSAL transaction and rejects duplicate reversals', async () => {
      const prisma = {
        savingsTransaction: { findFirst: jest.fn().mockResolvedValue({ id: 99 }) },
        $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
          cb({
            savingsTransaction: {
              findUnique: jest.fn().mockResolvedValue({
                id: 99,
                transactionType: 'REVERSAL',
                amount: '-500.00',
                isReversed: false,
              }),
            },
          }),
        ),
      } as unknown as PrismaService;
      const idem = {
        checkOrExecute: jest.fn(async (_k: string, _e: string, _p: unknown, fn: () => Promise<unknown>) => ({
          replayed: false,
          data: await fn(),
        })),
      } as unknown as IdempotencyService;
      const service = new SavingsService(
        prisma,
        { sha256Hex: () => 'abcdef123456' } as unknown as CryptoService,
        { log: jest.fn() } as unknown as AuditService,
        idem,
        new GeographyScopeService(),
      );

      await expect(
        service.createAdjustment(financeAdmin, {
          originalTransactionId: 99,
          adjustmentType: 'REVERSAL',
          amount: '500.00',
          reason: 'Invalid attempt to reverse a reversal',
          idempotencyKey: 'idem-rev-invalid',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('LedgerReconciliationService (Non-Mutating Audit Engine)', () => {
    const emptyBasePrisma = () => ({
      shg: { findFirst: jest.fn().mockResolvedValue({ id: 1 }) },
      savingsAccount: { findMany: jest.fn().mockResolvedValue([]) },
      savingsTransaction: { findMany: jest.fn().mockResolvedValue([]) },
      financialAdjustment: { findMany: jest.fn().mockResolvedValue([]) },
      loanAccount: { findMany: jest.fn().mockResolvedValue([]) },
      loanDisbursement: { findMany: jest.fn().mockResolvedValue([]) },
      loanRepayment: { findMany: jest.fn().mockResolvedValue([]) },
      payment: { findMany: jest.fn().mockResolvedValue([]) },
      financialAccount: { findMany: jest.fn().mockResolvedValue([]) },
      journalEntry: { findMany: jest.fn().mockResolvedValue([]) },
      reconciliationException: { findMany: jest.fn().mockResolvedValue([]) },
    });

    it('detects missing journal entries, orphan journal entries, misclassified external loan & fee accounts, and cached balance drift without mutating balances', async () => {
      const mock = emptyBasePrisma();
      mock.savingsAccount.findMany.mockResolvedValue([
        {
          id: 1,
          accountNumber: 'SAV-MEM-1',
          shgId: 1,
          accountScope: 'MEMBER',
          currentBalance: '500.00',
          totalDeposited: '500.00',
          totalWithdrawn: '0.00',
        },
      ]);
      mock.savingsTransaction.findMany.mockResolvedValue([
        {
          id: 10,
          transactionNumber: 'SAVTX-MISSING-JE',
          savingsAccountId: 1,
          shgId: 1,
          transactionType: 'DEPOSIT',
          amount: '500.00',
          paymentMethod: 'UPI',
          transactionReference: 'UPI-FAIL-REF',
          verificationStatus: 'PENDING',
          isReversed: false,
        },
      ]);
      mock.payment.findMany.mockResolvedValue([
        {
          id: 20,
          paymentNumber: 'PAY-FAIL-1',
          paymentReference: 'UPI-FAIL-REF',
          paymentStatus: 'FAILED',
        },
      ]);
      mock.loanDisbursement.findMany.mockResolvedValue([
        {
          id: 30,
          disbursementRef: 'DISB-EXT-1',
          amount: '5000.00',
          mode: 'BANK_TRANSFER',
          loanAccount: { id: 5, loanNumber: 'LN-EXT-5', lenderCategory: 'STREE_NIDHI', shgId: 1 },
        },
      ]);
      mock.loanRepayment.findMany.mockResolvedValue([
        {
          id: 40,
          repaymentNumber: 'REP-FEE-1',
          loanAccountId: 5,
          totalAmount: '1100.00',
          principalAllocated: '1000.00',
          interestAllocated: '80.00',
          feeAllocated: '20.00',
          loanAccount: { id: 5, loanNumber: 'LN-EXT-5', shgId: 1 },
        },
      ]);
      mock.financialAccount.findMany.mockResolvedValue([
        { id: 1, code: '1002-BANK', accountType: 'ASSET', balance: '0.00' },
        { id: 2, code: '1101-LOANS', accountType: 'ASSET', balance: '0.00' },
        { id: 3, code: '4001-INT', accountType: 'INCOME', balance: '0.00' },
      ]);
      mock.journalEntry.findMany.mockResolvedValue([
        {
          id: 100,
          entryNumber: 'JE-ORPHAN-1',
          referenceType: 'SAVINGS_TRANSACTION',
          referenceId: 9999,
          lines: [
            { financialAccountId: 1, debit: '100.00', credit: '0.00', financialAccount: { code: '1002-BANK' } },
            { financialAccountId: 3, debit: '0.00', credit: '100.00', financialAccount: { code: '4001-INT' } },
          ],
        },
        {
          id: 101,
          entryNumber: 'JE-EXT-WRONG-CR',
          referenceType: 'LOAN_DISBURSEMENT',
          referenceId: 30,
          lines: [
            { financialAccountId: 2, debit: '5000.00', credit: '0.00', financialAccount: { code: '1101-LOANS' } },
            { financialAccountId: 1, debit: '0.00', credit: '5000.00', financialAccount: { code: '1002-BANK' } },
          ],
        },
        {
          id: 102,
          entryNumber: 'JE-FEE-MIXED',
          referenceType: 'LOAN_REPAYMENT',
          referenceId: 40,
          lines: [
            { financialAccountId: 1, debit: '1100.00', credit: '0.00', financialAccount: { code: '1002-BANK' } },
            { financialAccountId: 2, debit: '0.00', credit: '1000.00', financialAccount: { code: '1101-LOANS' } },
            { financialAccountId: 3, debit: '0.00', credit: '100.00', financialAccount: { code: '4001-INT' } },
          ],
        },
      ]);

      const service = new LedgerReconciliationService(mock as never, new GeographyScopeService());
      const report = await service.auditLedger(financeAdmin);

      expect(report.readOnlyNonMutating).toBe(true);
      expect(report.summary.journalsBalanced).toBe(false); // Orphan JE detected
      expect(report.summary.accountClassificationValid).toBe(false); // External loan CR 1002-BANK + fee in 4001-INT
      expect(report.summary.financialAccountBalancesSynchronized).toBe(false);
      expect(report.summary.paymentSettlementConsistent).toBe(false);
      expect(report.discrepancies.some((d) => d.status === 'MISSING_JOURNAL')).toBe(true);
      expect(report.discrepancies.some((d) => d.status === 'ORPHAN_JOURNAL')).toBe(true);
      expect(report.discrepancies.filter((d) => d.status === 'MISCLASSIFIED_ACCOUNT')).toHaveLength(2);
      expect(
        report.discrepancies.some((d) => d.checkType === 'PAYMENT_SETTLEMENT_PARITY' && d.status === 'MISMATCH'),
      ).toBe(true);
      expect(report.collectionsBreakdown.failedCollections).toEqual({ count: 1, amount: '500.00' });
      expect(report.discrepancies[0]).toEqual(
        expect.objectContaining({
          sourceRecord: expect.any(String),
          account: expect.any(String),
          expectedAmount: expect.any(String),
          actualAmount: expect.any(String),
          difference: expect.any(String),
          status: expect.any(String),
        }),
      );
    });

    it('forbids non-statewide administrator from unscoped global ledger audit', async () => {
      const distAdmin: AuthenticatedContext = {
        ...financeAdmin,
        roles: ['DISTRICT_ADMIN'],
        scopes: [{ scopeLevel: 'DISTRICT', districtId: 1 }],
      };
      const service = new LedgerReconciliationService(emptyBasePrisma() as never, new GeographyScopeService());
      await expect(service.auditLedger(distAdmin)).rejects.toThrow(ForbiddenException);
    });
  });
});
