import { ForbiddenException } from '@nestjs/common';
import { FieldOperationsService } from './field-operations.service';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { SavingsService } from '../savings/savings.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

describe('FieldOperationsService', () => {
  const foUser: AuthenticatedContext = {
    userId: 11,
    publicId: 'user-11',
    username: 'field_officer1',
    fullName: 'Anitha Kotha',
    fieldOfficerId: 1,
    roles: ['FIELD_OFFICER'],
    permissions: ['field:read', 'field:sync'],
    scopes: [{ scopeLevel: 'MANDAL', mandalId: 1 }],
  };

  it('denies visit logging or sync when user lacks an explicit fieldOfficerId (never falls back to arbitrary officer)', async () => {
    const noFoUser: AuthenticatedContext = { ...foUser, fieldOfficerId: null };
    const service = new FieldOperationsService(
      {} as PrismaService,
      {} as AuditService,
      {} as SavingsService,
      new GeographyScopeService(),
    );

    await expect(
      service.logVisit(noFoUser, { shgId: 1, visitDate: '2026-12-04', purpose: 'Test visit', status: 'COMPLETED' }),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.syncOfflineEvents(noFoUser, {
        events: [
          {
            clientEventUuid: '11111111-1111-4111-8111-111111111111',
            deviceId: 'DEV-1',
            eventType: 'FIELD_VISIT',
            clientCreatedAt: '2026-12-03T10:00:00.000Z',
            payload: { shgId: 1, purpose: 'Visit' },
          },
        ],
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('ignores duplicate clientEventUuid and flags conflicting transaction references', async () => {
    const prisma = {
      fieldOfficer: { findUnique: jest.fn().mockResolvedValue({ id: 1 }) },
      offlineSyncEvent: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce({ id: 100 })
          .mockResolvedValueOnce(null),
        create: jest.fn().mockResolvedValue({ id: 101 }),
      },
      savingsTransaction: {
        findUnique: jest.fn().mockResolvedValue({
          id: 50,
          transactionNumber: 'SAVTX-001',
          amount: '500.00',
        }),
      },
      syncConflict: { create: jest.fn().mockResolvedValue({ id: 200 }) },
    } as unknown as PrismaService;
    const audit = { log: jest.fn() } as unknown as AuditService;
    const savings = { recordCollection: jest.fn() } as unknown as SavingsService;

    const service = new FieldOperationsService(prisma, audit, savings, new GeographyScopeService());

    const res = await service.syncOfflineEvents(
      foUser,
      {
        events: [
          {
            clientEventUuid: '11111111-1111-4111-8111-111111111111',
            deviceId: 'DEV-1',
            eventType: 'FIELD_VISIT',
            clientCreatedAt: '2026-12-03T10:00:00.000Z',
            payload: { shgId: 1, purpose: 'Visit' },
          },
          {
            clientEventUuid: '22222222-2222-4222-8222-222222222222',
            deviceId: 'DEV-1',
            eventType: 'SAVINGS_COLLECTION',
            clientCreatedAt: '2026-12-03T10:05:00.000Z',
            payload: { shgId: 1, memberId: 1, amount: '500.00', transactionReference: 'REF-DUP-1' },
          },
        ],
      },
      'REQ-FO-1',
    );

    expect(res.processed).toBe(2);
    expect(res.results[0].status).toBe('DUPLICATE_IGNORED');
    expect(res.results[1].status).toBe('CONFLICT');
    expect(savings.recordCollection).not.toHaveBeenCalled();
  });
});
