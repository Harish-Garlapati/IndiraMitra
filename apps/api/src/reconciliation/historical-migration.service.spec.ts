import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { HistoricalMigrationService } from './historical-migration.service';
import { LedgerService } from '../common/services/ledger.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext } from '../common/services/geography-scope.service';
import { PrismaService } from '../database/prisma.service';

describe('Phase 4E — HistoricalMigrationService (Dry-Run, Eligibility & Approval Gates)', () => {
  const superAdmin: AuthenticatedContext = {
    userId: 1,
    publicId: 'u-sa',
    username: 'superadmin',
    fullName: 'Super Admin',
    roles: ['SUPER_ADMIN'],
    permissions: ['payment:reconcile', 'settings:manage'],
    scopes: [{ scopeLevel: 'STATE', stateId: 1 }],
  };

  const buildBasePrisma = (overrides: Record<string, unknown> = {}) =>
    ({
      savingsTransaction: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      financialAdjustment: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      loanDisbursement: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      loanRepayment: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      payment: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      journalEntry: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockResolvedValue(null),
      },
      financialAccount: {
        findMany: jest.fn().mockResolvedValue([
          { id: 1, code: '1001-CASH', accountType: 'ASSET', balance: '0.00' },
          { id: 2, code: '1002-BANK', accountType: 'ASSET', balance: '0.00' },
          { id: 3, code: '2001-SAVINGS', accountType: 'LIABILITY', balance: '0.00' },
          { id: 4, code: '1101-LOANS', accountType: 'ASSET', balance: '0.00' },
          { id: 5, code: '2101-EXT-LOANS', accountType: 'LIABILITY', balance: '0.00' },
          { id: 6, code: '4001-INT', accountType: 'INCOME', balance: '0.00' },
          { id: 7, code: '4002-FEES', accountType: 'INCOME', balance: '0.00' },
        ]),
      },
      savingsAccount: { findMany: jest.fn().mockResolvedValue([]) },
      loanAccount: { findMany: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn(),
      ...overrides,
    }) as unknown as PrismaService;

  it('executes strictly read-only dry-run, excludes PENDING/FAILED payments, detects duplicates & ambiguous allocations', async () => {
    const mockTxFn = jest.fn();
    const prisma = buildBasePrisma({
      savingsTransaction: {
        findMany: jest.fn().mockImplementation(async ({ where }: { where: { transactionType: string } }) => {
          if (where.transactionType === 'REVERSAL') return [];
          return [
            {
              id: 101,
              transactionNumber: 'SAVTX-OK-101',
              shgId: 4,
              memberId: 31,
              paymentMethod: 'CASH',
              transactionReference: 'REF-101',
              amount: '300.00',
              transactionDate: new Date('2026-09-10T00:00:00Z'),
              verificationStatus: 'VERIFIED',
              isReversed: false,
            },
            {
              id: 102,
              transactionNumber: 'SAVTX-PEND-102',
              shgId: 4,
              memberId: 32,
              paymentMethod: 'UPI',
              transactionReference: 'UPI-PEND-102',
              amount: '400.00',
              transactionDate: new Date('2026-09-10T00:00:00Z'),
              verificationStatus: 'PENDING',
              isReversed: false,
            },
            {
              id: 103,
              transactionNumber: 'SAVTX-DUP-103',
              shgId: 4,
              memberId: 33,
              paymentMethod: 'CASH',
              transactionReference: 'REF-DUP-103',
              amount: '500.00',
              transactionDate: new Date('2026-09-10T00:00:00Z'),
              verificationStatus: 'VERIFIED',
              isReversed: false,
            },
          ];
        }),
      },
      payment: {
        findMany: jest.fn().mockResolvedValue([
          { paymentReference: 'UPI-PEND-102', paymentNumber: 'PAY-102', paymentStatus: 'RECORDED_PENDING_CONFIRMATION' },
        ]),
      },
      journalEntry: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 9,
            entryNumber: 'JE-OTHER-REF',
            referenceType: 'OTHER',
            referenceId: 9,
            narration: 'Manual posting mentioning SAVTX-DUP-103',
            lines: [],
          },
        ]),
      },
      loanRepayment: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 201,
            repaymentNumber: 'REP-AMBIG-201',
            paymentReference: 'REF-AMBIG-201',
            paymentMethod: 'UPI',
            totalAmount: '1000.00',
            principalAllocated: '800.00',
            interestAllocated: '100.00',
            feeAllocated: '0.00', // 800 + 100 != 1000 -> AMBIGUOUS
            repaymentDate: new Date('2026-09-15T00:00:00Z'),
            loanAccount: { shgId: 1, memberId: 1, loanNumber: 'LN-1', lenderCategory: 'INTERNAL_SHG' },
          },
        ]),
      },
      $transaction: mockTxFn,
    });

    const service = new HistoricalMigrationService(
      prisma,
      { recalculateAccountBalancesFromJournal: jest.fn() } as unknown as LedgerService,
      { log: jest.fn() } as unknown as AuditService,
    );

    const manifest = await service.generateDryRunManifest();
    expect(manifest.dryRunOnly).toBe(true);
    expect(manifest.databaseWriteExecuted).toBe(false);
    expect(mockTxFn).not.toHaveBeenCalled();

    expect(manifest.summary.eligibleCount).toBe(1); // Only SAVTX-OK-101
    expect(manifest.summary.ineligibleCount).toBe(1); // SAVTX-PEND-102 excluded
    expect(manifest.summary.duplicateCount).toBe(1); // SAVTX-DUP-103 flagged
    expect(manifest.summary.ambiguousCount).toBe(1); // REP-AMBIG-201 flagged
    expect(manifest.summary.totalProposedDebit).toBe('300.00');
    expect(manifest.summary.totalProposedCredit).toBe('300.00');
    expect(manifest.summary.isBatchBalanced).toBe(true);

    const csv = service.manifestToCsv(manifest);
    expect(csv).toContain('JE-HIST-SAV-101');
    expect(csv).toContain('INELIGIBLE_PENDING_OR_FAILED');
  });

  it('enforces explicit opt-in env flag, approval flag, manifestHash match, and blocks ambiguous execution', async () => {
    const prisma = buildBasePrisma({
      loanRepayment: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 201,
            repaymentNumber: 'REP-AMBIG-201',
            paymentReference: 'REF-AMBIG-201',
            paymentMethod: 'UPI',
            totalAmount: '1000.00',
            principalAllocated: '800.00',
            interestAllocated: '100.00',
            feeAllocated: '0.00',
            repaymentDate: new Date('2026-09-15T00:00:00Z'),
            loanAccount: { shgId: 1, memberId: 1, loanNumber: 'LN-1', lenderCategory: 'INTERNAL_SHG' },
          },
        ]),
      },
    });
    const service = new HistoricalMigrationService(
      prisma,
      { recalculateAccountBalancesFromJournal: jest.fn() } as unknown as LedgerService,
      { log: jest.fn() } as unknown as AuditService,
    );

    const prevEnv = process.env.ALLOW_HISTORICAL_LEDGER_APPLY;
    delete process.env.ALLOW_HISTORICAL_LEDGER_APPLY;
    try {
      await expect(
        service.applyApprovedMigration(superAdmin, {
          approved: true,
          approvalReference: 'GOV-RES-2026-001',
          expectedManifestHash: '0'.repeat(64),
        }),
      ).rejects.toThrow(ForbiddenException);

      await expect(
        service.applyApprovedMigration(superAdmin, {
          approved: false,
          approvalReference: 'GOV-RES-2026-001',
          expectedManifestHash: '0'.repeat(64),
          allowInLiveEnv: true,
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.applyApprovedMigration(superAdmin, {
          approved: true,
          approvalReference: 'GOV-RES-2026-001',
          expectedManifestHash: '0'.repeat(64),
          allowInLiveEnv: true,
        }),
      ).rejects.toThrow(ConflictException);

      const m = await service.generateDryRunManifest();
      await expect(
        service.applyApprovedMigration(superAdmin, {
          approved: true,
          approvalReference: 'GOV-RES-2026-001',
          expectedManifestHash: m.manifestHash,
          allowInLiveEnv: true,
        }),
      ).rejects.toThrow(ConflictException); // Blocked by ambiguous record
    } finally {
      if (prevEnv !== undefined) process.env.ALLOW_HISTORICAL_LEDGER_APPLY = prevEnv;
    }
  });
});
