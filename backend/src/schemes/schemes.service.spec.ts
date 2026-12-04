import { ForbiddenException } from '@nestjs/common';
import { SchemesService } from './schemes.service';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

describe('SchemesService', () => {
  const user: AuthenticatedContext = {
    userId: 3,
    publicId: 'user-3',
    username: 'scheme_admin',
    fullName: 'Priya Menon',
    roles: ['SCHEME_ADMIN'],
    permissions: ['scheme:read', 'scheme:apply', 'scheme:administer'],
    scopes: [{ scopeLevel: 'STATE', stateId: 1 }],
  };

  it('prevents ordinary members from applying for welfare schemes on behalf of other members', async () => {
    const memberUser: AuthenticatedContext = {
      ...user,
      userId: 14,
      username: 'member_kavitha',
      memberId: 15,
      roles: ['SHG_MEMBER'],
      scopes: [{ scopeLevel: 'SHG', shgId: 2 }],
    };
    const prisma = {} as PrismaService;
    const geoScope = new GeographyScopeService();
    const audit = { log: jest.fn() } as unknown as AuditService;
    const service = new SchemesService(prisma, geoScope, audit);

    await expect(
      service.apply(memberUser, { schemeId: 1, shgId: 2, memberId: 1, consentGranted: true }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('submits prototype scheme application with NOT_VERIFIED_EXTERNAL guard and audit log', async () => {
    const txMock = {
      schemeApplication: {
        create: jest.fn().mockResolvedValue({ id: 77, applicationNumber: 'SAPP-0077', status: 'SUBMITTED' }),
      },
      schemeStatusHistory: { create: jest.fn().mockResolvedValue({}) },
    };
    const prisma = {
      shgMembership: { findFirst: jest.fn().mockResolvedValue({ id: 1 }) },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    } as unknown as PrismaService;
    const geoScope = new GeographyScopeService();
    const audit = { log: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new SchemesService(prisma, geoScope, audit);
    const app = await service.apply(user, { schemeId: 1, shgId: 1, memberId: 1, consentGranted: true }, 'REQ-SCH-1');

    expect(app.status).toBe('SUBMITTED');
    expect(txMock.schemeApplication.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ departmentVerification: 'NOT_VERIFIED_EXTERNAL' }),
      }),
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'SCHEME_APPLICATION_SUBMITTED', entityId: 77 }),
      txMock,
    );
  });
});
