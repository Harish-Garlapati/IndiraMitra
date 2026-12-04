import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ApprovalsService } from './approvals.service';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

describe('ApprovalsService', () => {
  const makerUser: AuthenticatedContext = {
    userId: 10,
    publicId: 'user-10',
    username: 'field_officer1',
    fullName: 'Anitha Kotha',
    roles: ['FIELD_OFFICER'],
    permissions: ['approval:read', 'approval:act'],
    scopes: [{ scopeLevel: 'DISTRICT', districtId: 1 }],
  };

  const checkerUser: AuthenticatedContext = {
    userId: 20,
    publicId: 'user-20',
    username: 'dist_warangal',
    fullName: 'Madhuri Devi',
    roles: ['DISTRICT_ADMIN'],
    permissions: ['approval:read', 'approval:act'],
    scopes: [{ scopeLevel: 'DISTRICT', districtId: 1 }],
  };

  const makeGeoScope = (statewide = false) =>
    ({
      hasStatewideAccess: jest.fn().mockReturnValue(statewide),
      buildShgWhere: jest.fn().mockReturnValue({ deletedAt: null, districtId: 1 }),
    }) as unknown as GeographyScopeService;

  it('enforces maker-checker segregation when maker tries to approve own request', async () => {
    const prisma = {
      approvalRequest: {
        findUnique: jest.fn().mockResolvedValue({
          id: 1,
          makerUserId: 10,
          entityType: 'SHG',
          entityId: 6,
          status: 'PENDING',
          workflow: { requireMakerChecker: true },
        }),
      },
      shg: { findFirst: jest.fn().mockResolvedValue({ id: 6 }) },
    } as unknown as PrismaService;
    const audit = { log: jest.fn() } as unknown as AuditService;
    const service = new ApprovalsService(prisma, audit, makeGeoScope());

    await expect(service.act(makerUser, 1, { action: 'APPROVE' })).rejects.toThrow(ForbiddenException);
  });

  it('rejects replay of already-finalized approval requests with ConflictException', async () => {
    const prisma = {
      approvalRequest: {
        findUnique: jest.fn().mockResolvedValue({
          id: 3,
          makerUserId: 10,
          entityType: 'SHG',
          entityId: 6,
          status: 'APPROVED',
          workflow: { requireMakerChecker: true },
        }),
      },
      shg: { findFirst: jest.fn().mockResolvedValue({ id: 6 }) },
    } as unknown as PrismaService;
    const audit = { log: jest.fn() } as unknown as AuditService;
    const service = new ApprovalsService(prisma, audit, makeGeoScope());

    await expect(service.act(checkerUser, 3, { action: 'REJECT' })).rejects.toThrow(ConflictException);
  });

  it('blocks acting on SHG approval outside caller district scope', async () => {
    const prisma = {
      approvalRequest: {
        findUnique: jest.fn().mockResolvedValue({
          id: 2,
          makerUserId: 10,
          entityType: 'SHG',
          entityId: 99,
          status: 'PENDING',
          workflow: { requireMakerChecker: true },
        }),
      },
      shg: { findFirst: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const audit = { log: jest.fn() } as unknown as AuditService;
    const service = new ApprovalsService(prisma, audit, makeGeoScope());

    await expect(service.act(checkerUser, 2, { action: 'APPROVE' })).rejects.toThrow(NotFoundException);
  });

  it('throws NotFoundException for unknown approval request', async () => {
    const prisma = {
      approvalRequest: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const audit = { log: jest.fn() } as unknown as AuditService;
    const service = new ApprovalsService(prisma, audit, makeGeoScope());

    await expect(service.act(checkerUser, 404, { action: 'APPROVE' })).rejects.toThrow(NotFoundException);
  });

  it('approves SHG request atomically with conditional status lock and updates target SHG status', async () => {
    const txMock = {
      approvalRequest: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 1, status: 'APPROVED' }),
      },
      approvalAction: { create: jest.fn().mockResolvedValue({}) },
      shg: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };
    const prisma = {
      approvalRequest: {
        findUnique: jest.fn().mockResolvedValue({
          id: 1,
          makerUserId: 10,
          entityType: 'SHG',
          entityId: 6,
          status: 'PENDING',
          workflow: { requireMakerChecker: true },
        }),
      },
      shg: { findFirst: jest.fn().mockResolvedValue({ id: 6 }) },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    } as unknown as PrismaService;
    const audit = { log: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;
    const service = new ApprovalsService(prisma, audit, makeGeoScope());

    const res = await service.act(checkerUser, 1, { action: 'APPROVE', reason: 'Verified documents' }, 'REQ-A1');

    expect(res.status).toBe('APPROVED');
    expect(txMock.shg.updateMany).toHaveBeenCalledWith({
      where: { id: 6, verificationStatus: 'PENDING' },
      data: { verificationStatus: 'VERIFIED' },
    });
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'APPROVAL_APPROVED', entityType: 'SHG', entityId: 6 }),
      txMock,
    );
  });
});
