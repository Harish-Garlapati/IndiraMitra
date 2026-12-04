import { ConflictException, ForbiddenException } from '@nestjs/common';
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

  it('isolates partial batch failures without crashing preceding events and preserves server CONFLICT state on retry', async () => {
    const txVisitCreate = jest.fn().mockResolvedValue({ id: 300 });
    const txSyncCreate = jest.fn().mockResolvedValue({ id: 301 });
    const prisma = {
      fieldOfficer: { findUnique: jest.fn().mockResolvedValue({ id: 1 }) },
      offlineSyncEvent: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce({ id: 88, syncStatus: 'CONFLICT' })
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce(null),
      },
      shg: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce({ id: 1 })
          .mockResolvedValueOnce(null), // Event #3 SHG out of scope -> per-event FAILED
      },
      $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          fieldVisit: { create: txVisitCreate },
          offlineSyncEvent: { create: txSyncCreate },
        }),
      ),
    } as unknown as PrismaService;

    const service = new FieldOperationsService(
      prisma,
      { log: jest.fn() } as unknown as AuditService,
      { recordCollection: jest.fn() } as unknown as SavingsService,
      new GeographyScopeService(),
    );

    const res = await service.syncOfflineEvents(foUser, {
      events: [
        {
          clientEventUuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          deviceId: 'DEV-1',
          eventType: 'FIELD_VISIT',
          clientCreatedAt: '2026-12-03T10:00:00.000Z',
          payload: { shgId: 1, purpose: 'Retry conflicted item' },
        },
        {
          clientEventUuid: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          deviceId: 'DEV-1',
          eventType: 'FIELD_VISIT',
          clientCreatedAt: '2026-12-03T10:01:00.000Z',
          payload: { shgId: 1, purpose: 'Valid visit' },
        },
        {
          clientEventUuid: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
          deviceId: 'DEV-1',
          eventType: 'FIELD_VISIT',
          clientCreatedAt: '2026-12-03T10:02:00.000Z',
          payload: { shgId: 99, purpose: 'Out of scope visit' },
        },
      ],
    });

    expect(res.results.map((r) => r.status)).toEqual(['CONFLICT', 'SYNCED', 'FAILED']);
    expect(txVisitCreate).toHaveBeenCalledTimes(1);
    expect(txSyncCreate).toHaveBeenCalledTimes(1);
  });

  it('requires OPEN conflict state and applies/rejects business effects accurately in resolveConflict', async () => {
    const syncEventUpdate = jest.fn().mockResolvedValue({});
    const fieldVisitCreate = jest.fn().mockResolvedValue({});
    const prisma = {
      syncConflict: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce({ id: 10, resolutionStatus: 'KEPT_SERVER', offlineSyncEvent: {} })
          .mockResolvedValueOnce({
            id: 11,
            resolutionStatus: 'OPEN',
            offlineSyncEvent: {
              id: 55,
              eventType: 'SAVINGS_COLLECTION',
              deviceId: 'DEV-1',
              clientEventUuid: 'uuid-11',
              clientCreatedAt: new Date(),
              payload: { shgId: 1, memberId: 1, amount: '500.00', transactionReference: 'DUP-REF-1' },
            },
          })
          .mockResolvedValueOnce({
            id: 12,
            resolutionStatus: 'OPEN',
            offlineSyncEvent: {
              id: 56,
              fieldOfficerId: 1,
              eventType: 'FIELD_VISIT',
              clientCreatedAt: new Date(),
              payload: { shgId: 1, purpose: 'Applied client visit' },
            },
          }),
      },
      savingsTransaction: {
        findUnique: jest.fn().mockResolvedValue({ id: 99 }), // duplicate ref still exists
      },
      $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          syncConflict: {
            updateMany: jest.fn().mockResolvedValue({ count: 1 }),
            findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 12, resolutionStatus: 'DISMISSED' }),
          },
          fieldVisit: { create: fieldVisitCreate },
          offlineSyncEvent: { update: syncEventUpdate },
        }),
      ),
    } as unknown as PrismaService;

    const service = new FieldOperationsService(
      prisma,
      { log: jest.fn() } as unknown as AuditService,
      { recordCollection: jest.fn() } as unknown as SavingsService,
      new GeographyScopeService(),
    );

    // Already resolved -> 409
    await expect(service.resolveConflict(foUser, 10, { resolutionStatus: 'DISMISSED' })).rejects.toThrow(
      ConflictException,
    );

    // ACCEPTED_CLIENT on colliding savings reference cannot falsely mark SYNCED -> 409
    await expect(
      service.resolveConflict(foUser, 11, { resolutionStatus: 'ACCEPTED_CLIENT' }),
    ).rejects.toThrow(ConflictException);

    // DISMISSED sets syncStatus = REJECTED (never SYNCED)
    await service.resolveConflict(foUser, 12, { resolutionStatus: 'DISMISSED' });
    expect(syncEventUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ syncStatus: 'REJECTED' }),
      }),
    );
  });
});
