import { NotFoundException } from '@nestjs/common';
import { GrievancesService } from './grievances.service';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

describe('GrievancesService', () => {
  const memberUser: AuthenticatedContext = {
    userId: 12,
    publicId: 'user-12',
    username: 'member_lakshmi',
    fullName: 'Lakshmi Boini',
    memberId: 1,
    roles: ['SHG_PRESIDENT'],
    permissions: ['grievance:read', 'grievance:create'],
    scopes: [{ scopeLevel: 'SHG', shgId: 1 }],
  };

  const makeGeoScope = (isMember = true, statewide = false) =>
    ({
      isMemberPortalUserOnly: jest.fn().mockReturnValue(isMember),
      hasStatewideAccess: jest.fn().mockReturnValue(statewide),
      buildShgWhere: jest.fn().mockReturnValue({ deletedAt: null, OR: [{ id: 1 }] }),
    }) as unknown as GeographyScopeService;

  it('throws NotFoundException when ticket is absent or outside caller visibility', async () => {
    const prisma = { grievance: { findFirst: jest.fn().mockResolvedValue(null) } } as unknown as PrismaService;
    const audit = { log: jest.fn() } as unknown as AuditService;

    const service = new GrievancesService(prisma, makeGeoScope(), audit);
    await expect(service.findOne(memberUser, 999)).rejects.toThrow(NotFoundException);
  });

  it('transitions grievance status cleanly and records status history and audit trail', async () => {
    const txMock = {
      grievance: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 4, status: 'IN_PROGRESS' }),
        update: jest.fn().mockResolvedValue({ id: 4, status: 'RESOLVED' }),
      },
      grievanceStatusHistory: { create: jest.fn().mockResolvedValue({}) },
    };
    const prisma = {
      grievance: { findFirst: jest.fn().mockResolvedValue({ id: 4 }) },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    } as unknown as PrismaService;
    const audit = { log: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new GrievancesService(prisma, makeGeoScope(false, false), audit);
    const updated = await service.updateStatus(
      memberUser,
      4,
      { status: 'RESOLVED', remarks: 'Issue resolved with member confirmation' },
      'REQ-G1',
    );

    expect(updated.status).toBe('RESOLVED');
    expect(txMock.grievanceStatusHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ fromStatus: 'IN_PROGRESS', toStatus: 'RESOLVED' }),
      }),
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'GRIEVANCE_RESOLVED', entityType: 'GRIEVANCE', entityId: 4 }),
      txMock,
    );
  });
});
