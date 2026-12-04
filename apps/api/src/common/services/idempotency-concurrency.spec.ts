import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { IdempotencyService } from './idempotency.service';
import { LoansService } from '../../loans/loans.service';
import { SavingsService } from '../../savings/savings.service';
import { AuthenticatedContext, GeographyScopeService } from './geography-scope.service';
import { PrismaService } from '../../database/prisma.service';
import { CryptoService } from './crypto.service';
import { AuditService } from './audit.service';

interface MockIdemRecord {
  idempotencyKey: string;
  endpoint: string;
  requestHash: string;
  responseCode: number;
  responseBody: unknown;
  expiresAt: Date;
  createdAt: Date;
}

interface DeleteWhereClause {
  idempotencyKey: string;
  responseCode?: number;
  expiresAt?: { lt: Date };
  createdAt?: { lt: Date };
  OR?: Array<{ expiresAt?: { lt: Date }; responseCode?: number; createdAt?: { lt: Date } }>;
}

function makeInMemIdemStore(initial?: MockIdemRecord) {
  const store = new Map<string, MockIdemRecord>();
  if (initial) store.set(initial.idempotencyKey, initial);

  const matchesClause = (
    rec: MockIdemRecord,
    clause: { expiresAt?: { lt: Date }; responseCode?: number; createdAt?: { lt: Date } },
  ) => {
    if (clause.responseCode !== undefined && rec.responseCode !== clause.responseCode) return false;
    if (clause.expiresAt && !(rec.expiresAt < clause.expiresAt.lt)) return false;
    if (clause.createdAt && !(rec.createdAt < clause.createdAt.lt)) return false;
    return true;
  };

  return {
    store,
    model: {
      deleteMany: jest.fn(async ({ where }: { where: DeleteWhereClause }) => {
        const rec = store.get(where.idempotencyKey);
        if (!rec) return { count: 0 };
        const ok = where.OR
          ? where.OR.some((c) => matchesClause(rec, c))
          : matchesClause(rec, where);
        if (ok) {
          store.delete(where.idempotencyKey);
          return { count: 1 };
        }
        return { count: 0 };
      }),
      create: jest.fn(async ({ data }: { data: Omit<MockIdemRecord, 'createdAt'> }) => {
        if (store.has(data.idempotencyKey)) {
          throw makeP2002Error();
        }
        const rec: MockIdemRecord = { ...data, createdAt: new Date() };
        store.set(data.idempotencyKey, rec);
        return rec;
      }),
      update: jest.fn(async ({ where, data }: { where: { idempotencyKey: string }; data: Partial<MockIdemRecord> }) => {
        const existing = store.get(where.idempotencyKey)!;
        const updated = { ...existing, ...data };
        store.set(where.idempotencyKey, updated);
        return updated;
      }),
      updateMany: jest.fn(
        async ({
          where,
          data,
        }: {
          where: { idempotencyKey: string; responseCode?: number };
          data: Partial<MockIdemRecord>;
        }) => {
          const existing = store.get(where.idempotencyKey);
          if (!existing) return { count: 0 };
          if (where.responseCode !== undefined && existing.responseCode !== where.responseCode) {
            return { count: 0 };
          }
          store.set(where.idempotencyKey, { ...existing, ...data });
          return { count: 1 };
        },
      ),
      findUnique: jest.fn(async ({ where }: { where: { idempotencyKey: string } }) => store.get(where.idempotencyKey) ?? null),
    },
  };
}

function makeP2002Error() {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: '6.0.0',
  });
}

describe('Phase 4A/4B Priority 3 — Atomic Idempotency & Concurrency Controls', () => {
  const officer: AuthenticatedContext = {
    userId: 99,
    publicId: 'u-officer',
    username: 'mandal_coord',
    fullName: 'Mandal Coordinator',
    roles: ['MANDAL_ADMIN'],
    permissions: ['loan:approve', 'loan:disburse', 'loan:repay', 'savings:adjust'],
    scopes: [{ scopeLevel: 'SHG', shgId: 1 }],
  };

  const mockCrypto = { sha256Hex: (v: string) => `hash:${v}` } as unknown as CryptoService;
  const mockAudit = { log: jest.fn() } as unknown as AuditService;

  describe('IdempotencyService.checkOrExecute', () => {
    it('executes handler once under concurrent calls with identical key and returns replayed result to waiter', async () => {
      const { model } = makeInMemIdemStore();
      const prisma = { idempotencyRecord: model } as unknown as PrismaService;
      const service = new IdempotencyService(prisma, mockCrypto);

      let executions = 0;
      const handler = async () => {
        executions += 1;
        await new Promise((r) => setTimeout(r, 40));
        return { receiptNumber: 'RCPT-ATOMIC-1', executions };
      };

      const [first, second] = await Promise.all([
        service.checkOrExecute('key-race-1', 'POST /api/v1/savings/collections', { amount: '500.00' }, handler),
        service.checkOrExecute('key-race-1', 'POST /api/v1/savings/collections', { amount: '500.00' }, handler),
      ]);

      expect(executions).toBe(1);
      expect(first.replayed).toBe(false);
      expect(second.replayed).toBe(true);
      expect(second.data).toEqual(first.data);
    });

    it('cleans up 102 processing claim when handler throws so retries are not wedged', async () => {
      const { store, model } = makeInMemIdemStore();
      const prisma = { idempotencyRecord: model } as unknown as PrismaService;
      const service = new IdempotencyService(prisma, mockCrypto);

      await expect(
        service.checkOrExecute('key-fail-1', 'POST /api/v1/test', { a: 1 }, async () => {
          throw new ConflictException('Business failure');
        }),
      ).rejects.toThrow(ConflictException);

      expect(store.size).toBe(0);
    });

    it('reclaims abandoned 102 processing lock left by a crashed process after stale timeout', async () => {
      const abandoned: MockIdemRecord = {
        idempotencyKey: 'key-crashed-102',
        endpoint: 'POST /api/v1/savings/collections',
        requestHash: 'hash:{"amount":"500.00"}',
        responseCode: 102,
        responseBody: { processing: true },
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 120_000), // 2 minutes old (> 60s stale lease)
      };
      const { store, model } = makeInMemIdemStore(abandoned);
      const prisma = { idempotencyRecord: model } as unknown as PrismaService;
      const service = new IdempotencyService(prisma, mockCrypto);

      const res = await service.checkOrExecute(
        'key-crashed-102',
        'POST /api/v1/savings/collections',
        { amount: '500.00' },
        async () => ({ recovered: true }),
      );

      expect(res.replayed).toBe(false);
      expect(res.data).toEqual({ recovered: true });
      expect(store.get('key-crashed-102')?.responseCode).toBe(201);
    });

    it('rejects reusing an existing idempotency key with a different payload', async () => {
      const existing: MockIdemRecord = {
        idempotencyKey: 'key-diff-1',
        endpoint: 'POST /api/v1/savings/collections',
        requestHash: 'hash:{"amount":"500.00"}',
        responseCode: 201,
        responseBody: { ok: true },
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: new Date(),
      };
      const prisma = {
        idempotencyRecord: {
          deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
          create: jest.fn().mockRejectedValue(makeP2002Error()),
          findUnique: jest.fn().mockResolvedValue(existing),
        },
      } as unknown as PrismaService;

      const service = new IdempotencyService(prisma, mockCrypto);
      const spy = jest.fn();

      await expect(
        service.checkOrExecute('key-diff-1', 'POST /api/v1/savings/collections', { amount: '900.00' }, spy),
      ).rejects.toThrow(ConflictException);
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('LoansService & SavingsService Atomic Locks & Bounds', () => {
    const unusedIdem = {} as unknown as IdempotencyService;

    it('rejects non-positive, over-requested sanctioned principal, REJECTED+amount, and concurrent approval lock loss', async () => {
      const prisma = {
        loanApplication: {
          findFirst: jest.fn().mockResolvedValue({
            id: 5,
            applicationNumber: 'APP-5',
            status: 'SUBMITTED',
            submittedByUserId: 10,
            requestedPrincipal: '5000.00',
            annualInterestRate: '12.00',
            tenureMonths: 12,
            shgId: 1,
            memberId: 2,
          }),
        },
        $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
          cb({
            loanApplication: {
              updateMany: jest.fn().mockResolvedValue({ count: 0 }),
            },
          }),
        ),
      } as unknown as PrismaService;

      const service = new LoansService(
        prisma,
        mockCrypto,
        mockAudit,
        unusedIdem,
        new GeographyScopeService(),
      );

      await expect(service.approveApplication(officer, 5, 'APPROVED', '0.00')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.approveApplication(officer, 5, 'APPROVED', '9000.00')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.approveApplication(officer, 5, 'REJECTED', '1000.00')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.approveApplication(officer, 5, 'APPROVED', '5000.00')).rejects.toThrow(
        ConflictException,
      );
    });

    it('rejects concurrent double-disbursement when optimistic status/version lock loses', async () => {
      const prisma = {
        loanAccount: {
          findFirst: jest.fn().mockResolvedValue({
            id: 7,
            loanNumber: 'LN-7',
            status: 'SANCTIONED',
            sanctionedPrincipal: '10000.00',
            annualInterestRate: '12.00',
            tenureMonths: 12,
            version: 1,
          }),
        },
        $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
          cb({
            loanAccount: {
              updateMany: jest.fn().mockResolvedValue({ count: 0 }),
            },
          }),
        ),
      } as unknown as PrismaService;

      const service = new LoansService(
        prisma,
        mockCrypto,
        mockAudit,
        unusedIdem,
        new GeographyScopeService(),
      );

      await expect(
        service.disburseLoan(officer, 7, 'BANK_TRANSFER', '2026-04-01'),
      ).rejects.toThrow(ConflictException);
    });

    it('maps Prisma P2002 unique reference race in recordRepayment to ConflictException', async () => {
      const prisma = {
        loanAccount: {
          findFirst: jest.fn().mockResolvedValue({ id: 7, shgId: 1 }),
        },
        $transaction: jest.fn().mockRejectedValue(makeP2002Error()),
      } as unknown as PrismaService;

      const idempotency = {
        checkOrExecute: jest.fn(
          async (_k: string, _e: string, _p: unknown, fn: () => Promise<unknown>) => ({
            replayed: false,
            data: await fn(),
          }),
        ),
      } as unknown as IdempotencyService;

      const service = new LoansService(
        prisma,
        mockCrypto,
        mockAudit,
        idempotency,
        new GeographyScopeService(),
      );

      await expect(
        service.recordRepayment(officer, 7, {
          loanAccountId: 7,
          amount: '1000.00',
          feePortion: '0.00',
          paymentMethod: 'BANK_TRANSFER',
          paymentReference: 'UTR-DUP-999',
          repaymentDate: '2026-04-01',
          idempotencyKey: 'idem-rep-race-1',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects concurrent savings reversal when atomic isReversed=false claim returns 0', async () => {
      const prisma = {
        savingsTransaction: {
          findFirst: jest.fn().mockResolvedValue({ id: 44 }),
        },
        $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
          cb({
            savingsTransaction: {
              findUnique: jest.fn().mockResolvedValue({
                id: 44,
                savingsAccountId: 12,
                shgId: 1,
                memberId: 3,
                transactionType: 'DEPOSIT',
                amount: '500.00',
                isReversed: false,
                transactionDate: new Date('2026-12-01'),
                paymentMethod: 'CASH',
              }),
              updateMany: jest.fn().mockResolvedValue({ count: 0 }),
            },
            savingsAccount: {
              findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 12, currentBalance: '1000.00', version: 1 }),
              findFirstOrThrow: jest.fn().mockResolvedValue({ id: 1, currentBalance: '5000.00', version: 1 }),
              updateMany: jest.fn().mockResolvedValue({ count: 1 }),
            },
          }),
        ),
      } as unknown as PrismaService;

      const idempotency = {
        checkOrExecute: jest.fn(
          async (_k: string, _e: string, _p: unknown, fn: () => Promise<unknown>) => ({
            replayed: false,
            data: await fn(),
          }),
        ),
      } as unknown as IdempotencyService;

      const service = new SavingsService(
        prisma,
        mockCrypto,
        mockAudit,
        idempotency,
        new GeographyScopeService(),
      );

      await expect(
        service.createAdjustment(officer, {
          originalTransactionId: 44,
          adjustmentType: 'REVERSAL',
          amount: '500.00',
          reason: 'Duplicate receipt correction',
          idempotencyKey: 'idem-rev-race-1',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('maps P2002 deterministic adjustment replay after crash before response persistence to ConflictException', async () => {
      const prisma = {
        savingsTransaction: {
          findFirst: jest.fn().mockResolvedValue({ id: 44 }),
        },
        $transaction: jest.fn().mockRejectedValue(makeP2002Error()),
      } as unknown as PrismaService;

      const idempotency = {
        checkOrExecute: jest.fn(
          async (_k: string, _e: string, _p: unknown, fn: () => Promise<unknown>) => ({
            replayed: false,
            data: await fn(),
          }),
        ),
      } as unknown as IdempotencyService;

      const service = new SavingsService(
        prisma,
        mockCrypto,
        mockAudit,
        idempotency,
        new GeographyScopeService(),
      );

      await expect(
        service.createAdjustment(officer, {
          originalTransactionId: 44,
          adjustmentType: 'CORRECTION_CREDIT',
          amount: '100.00',
          reason: 'Recovered post-commit crash correction',
          idempotencyKey: 'idem-corr-crash-1',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });
});
