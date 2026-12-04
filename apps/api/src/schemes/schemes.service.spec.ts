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

  it('submits prototype scheme application with NOT_VERIFIED_EXTERNAL guard and audit log', async () => {
    const txMock = {
      schemeApplication: {
        create: jest.fn().mockResolvedValue({ id: 77, applicationNumber: 'SAPP-0077', status: 'SUBMITTED' }),
      },
      schemeStatusHistory: { create: jest.fn().mockResolvedValue({}) },
    };
    const prisma = { $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)) } as unknown as PrismaService;
    const geoScope = { buildShgWhere: jest.fn() } as unknown as GeographyScopeService;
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
