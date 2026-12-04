import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ApprovalsService } from './approvals.service';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

describe('ApprovalsService', () => {
  const makerUser: AuthenticatedContext = {
    userId: 10,
    publicId: 'user-10',
    username: 'field_officer1',
    fullName: 'Anitha Kotha',
    roles: ['FIELD_OFFICER'],
    permissions: ['approval:read', 'approval:act'],
    scopes: [],
  };

  const checkerUser: AuthenticatedContext = {
    userId: 20,
    publicId: 'user-20',
    username: 'dist_warangal',
    fullName: 'Madhuri Devi',
    roles: ['DISTRICT_ADMIN'],
    permissions: ['approval:read', 'approval:act'],
    scopes: [],
  };

  it('enforces maker-checker segregation when maker tries to approve own request', async () => {
    const prisma = {
      approvalRequest: {
        findUnique: jest.fn().mockResolvedValue({
          id: 1,
          makerUserId: 10,
          entityType: 'SHG',
          entityId: 6,
          workflow: { requireMakerChecker: true },
        }),
      },
    } as unknown as PrismaService;
    const audit = { log: jest.fn() } as unknown as AuditService;
    const service = new ApprovalsService(prisma, audit);

    await expect(service.act(makerUser, 1, { action: 'APPROVE' })).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException for unknown approval request', async () => {
    const prisma = {
      approvalRequest: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const audit = { log: jest.fn() } as unknown as AuditService;
    const service = new ApprovalsService(prisma, audit);

    await expect(service.act(checkerUser, 404, { action: 'APPROVE' })).rejects.toThrow(NotFoundException);
  });

  it('approves SHG request in transaction and updates target SHG status', async () => {
    const txMock = {
      approvalRequest: { update: jest.fn().mockResolvedValue({ id: 1, status: 'APPROVED' }) },
      approvalAction: { create: jest.fn().mockResolvedValue({}) },
      shg: { update: jest.fn().mockResolvedValue({}) },
      loanApplication: { update: jest.fn() },
    };
    const prisma = {
      approvalRequest: {
        findUnique: jest.fn().mockResolvedValue({
          id: 1,
          makerUserId: 10,
          entityType: 'SHG',
          entityId: 6,
          workflow: { requireMakerChecker: true },
        }),
      },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    } as unknown as PrismaService;
    const audit = { log: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;
    const service = new ApprovalsService(prisma, audit);

    const res = await service.act(checkerUser, 1, { action: 'APPROVE', reason: 'Verified documents' }, 'REQ-A1');

    expect(res.status).toBe('APPROVED');
    expect(txMock.shg.update).toHaveBeenCalledWith({
      where: { id: 6 },
      data: { verificationStatus: 'VERIFIED' },
    });
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'APPROVAL_APPROVED', entityType: 'SHG', entityId: 6 }),
      txMock,
    );
  });
});
