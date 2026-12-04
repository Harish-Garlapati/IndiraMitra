import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ReconciliationService } from './reconciliation.service';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

describe('ReconciliationService', () => {
  const financeUser: AuthenticatedContext = {
    userId: 7,
    publicId: 'user-7',
    username: 'finance_admin',
    fullName: 'Deepika Sharma',
    roles: ['FINANCE_ADMIN'],
    permissions: ['payment:reconcile'],
    scopes: [{ scopeLevel: 'STATE', stateId: 1 }],
  };

  it('computes exact paise variance and flags unconfirmed payments and orphan provider events', async () => {
    const txMock = {
      paymentReconciliationRun: {
        create: jest.fn().mockResolvedValue({ id: 91, runNumber: 'REC-00000091' }),
        update: jest.fn().mockImplementation(async ({ data }) => ({ id: 91, runNumber: 'REC-00000091', ...data })),
      },
      reconciliationItem: { create: jest.fn().mockResolvedValue({}) },
      reconciliationException: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({}),
      },
    };

    const prisma = {
      payment: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 1,
            paymentNumber: 'PAY-1',
            paymentReference: 'REF-1',
            amount: '1000.50',
            paymentStatus: 'CONFIRMED',
          },
          {
            id: 2,
            paymentNumber: 'PAY-2',
            paymentReference: 'REF-2',
            amount: '500.25',
            paymentStatus: 'RECORDED_PENDING_CONFIRMATION',
          },
        ]),
      },
      paymentProviderEvent: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 10,
            paymentId: null,
            providerEventId: 'EVT-ORPHAN',
            paymentRef: 'ORPHAN-REF',
            amount: '200.00',
          },
        ]),
      },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    } as unknown as PrismaService;

    const audit = { log: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;
    const service = new ReconciliationService(prisma, audit, new GeographyScopeService());

    const run = await service.runReconciliation(financeUser, '2026-12-01', '2026-12-05', 'REQ-1');

    expect(run.expectedTotal).toBe('1500.75');
    expect(run.recordedTotal).toBe('1500.75');
    expect(run.confirmedTotal).toBe('1200.50');
    expect(run.varianceAmount).toBe('300.25');
    expect(run.matchedCount).toBe(1);
    expect(run.exceptionCount).toBe(2);
    expect(txMock.reconciliationException.create).toHaveBeenCalledTimes(2);
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'RECONCILIATION_RUN_EXECUTED',
        entityType: 'RECONCILIATION_RUN',
        entityId: 91,
        requestId: 'REQ-1',
      }),
      txMock,
    );
  });

  it('throws NotFoundException when resolving a non-existent exception', async () => {
    const prisma = {
      reconciliationException: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;
    const audit = { log: jest.fn() } as unknown as AuditService;
    const service = new ReconciliationService(prisma, audit, new GeographyScopeService());

    await expect(service.resolveException(financeUser, 999, 'RESOLVED', 'Fixed manually')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('does not treat CASH_RECORDED or failed orphan webhooks as confirmed, and blocks overwriting RESOLVED exceptions', async () => {
    const txMock = {
      paymentReconciliationRun: {
        create: jest.fn().mockResolvedValue({ id: 92, runNumber: 'REC-00000092' }),
        update: jest.fn().mockImplementation(async ({ data }) => ({ id: 92, ...data })),
      },
      reconciliationItem: { create: jest.fn().mockResolvedValue({}) },
      reconciliationException: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({}),
      },
    };

    const prisma = {
      payment: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 1,
            paymentNumber: 'PAY-CASH-1',
            paymentReference: 'CASH-1',
            amount: '500.00',
            paymentStatus: 'CASH_RECORDED',
          },
        ]),
      },
      paymentProviderEvent: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 20,
            paymentId: null,
            providerEventId: 'EVT-FAIL-ORPHAN',
            paymentRef: 'ORPHAN-FAIL',
            eventType: 'PAYMENT_FAILED',
            amount: '300.00',
          },
        ]),
      },
      reconciliationException: {
        findFirst: jest.fn().mockResolvedValue({ id: 5, status: 'RESOLVED' }),
      },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    } as unknown as PrismaService;

    const audit = { log: jest.fn() } as unknown as AuditService;
    const service = new ReconciliationService(prisma, audit, new GeographyScopeService());

    const run = await service.runReconciliation(financeUser, '2026-12-01', '2026-12-05');
    expect(run.confirmedTotal).toBe('0.00');
    expect(run.varianceAmount).toBe('500.00');
    expect(txMock.reconciliationException.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ exceptionType: 'UNVERIFIED_CASH' }),
      }),
    );

    await expect(service.resolveException(financeUser, 5, 'RESOLVED', 'short')).rejects.toThrow(
      BadRequestException,
    );
    await expect(
      service.resolveException(financeUser, 5, 'ESCALATED', 'Attempt to reopen resolved item'),
    ).rejects.toThrow(ConflictException);
  });
});
