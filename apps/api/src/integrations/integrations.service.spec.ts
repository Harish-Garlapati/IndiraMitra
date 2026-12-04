import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IntegrationsService } from './integrations.service';
import { SerpAdapter } from './adapters/serp.adapter';
import { MepmaAdapter } from './adapters/mepma.adapter';
import { LokosAdapter } from './adapters/lokos.adapter';
import { StreeNidhiAdapter } from './adapters/stree-nidhi.adapter';
import { BankAdapter } from './adapters/bank.adapter';
import { UpiAdapter } from './adapters/upi.adapter';
import { SmsAdapter } from './adapters/sms.adapter';
import { WhatsappAdapter } from './adapters/whatsapp.adapter';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

describe('IntegrationsService & Mock Sandbox Adapters', () => {
  const adminUser: AuthenticatedContext = {
    userId: 1,
    publicId: 'user-1',
    username: 'superadmin',
    fullName: 'Aarav Rao',
    roles: ['SUPER_ADMIN'],
    permissions: ['integration:read', 'integration:manage'],
    scopes: [{ scopeLevel: 'STATE', stateId: 1 }],
  };

  function createService(integrationMode = 'mock', prismaOverride?: Partial<PrismaService>) {
    const txMock = {
      integrationSyncJob: {
        create: jest.fn().mockResolvedValue({ id: 5, jobCode: 'JOB-SERP-001', status: 'COMPLETED' }),
      },
      integrationSyncLog: { create: jest.fn().mockResolvedValue({}) },
      integrationConfig: { update: jest.fn().mockResolvedValue({}) },
    };

    const prisma = {
      integrationConfig: {
        findMany: jest.fn().mockResolvedValue([]),
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: 1,
          providerCode: 'SERP',
          providerName: 'SERP Telangana Portal Adapter',
          adapterMode: 'MOCK_SANDBOX',
        }),
      },
      shg: { count: jest.fn().mockResolvedValue(15) },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
      ...prismaOverride,
    } as unknown as PrismaService;

    const audit = { log: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;
    const config = {
      get: jest.fn().mockImplementation((key: string) => (key === 'INTEGRATION_MODE' ? integrationMode : undefined)),
    } as unknown as ConfigService;

    const service = new IntegrationsService(
      prisma,
      audit,
      config,
      new SerpAdapter(),
      new MepmaAdapter(),
      new LokosAdapter(),
      new StreeNidhiAdapter(),
      new BankAdapter(),
      new UpiAdapter(),
      new SmsAdapter(),
      new WhatsappAdapter(),
    );

    return { service, txMock, audit, prisma };
  }

  it('registers all 8 adapters strictly in MOCK_SANDBOX mode', () => {
    const { service } = createService();
    const expectedCodes = [
      'SERP',
      'MEPMA',
      'LOKOS',
      'STREE_NIDHI',
      'BANK_NEFT',
      'UPI_GATEWAY',
      'SMS_GW',
      'WHATSAPP_GW',
    ];

    for (const code of expectedCodes) {
      const adapter = service.getAdapter(code);
      expect(adapter).toBeDefined();
      expect(adapter?.supportedMode).toBe('MOCK_SANDBOX');
      expect(adapter?.healthCheck()).toEqual({
        ok: true,
        mode: 'MOCK_SANDBOX',
        providerCode: code,
      });
    }
  });

  it('executes dry-run sandbox sync via registered adapter and logs audit event', async () => {
    const { service, txMock, audit } = createService('mock');

    const job = await service.runSandboxSync(adminUser, 'serp', 'REQ-INT-1');

    expect(job.status).toBe('COMPLETED');
    expect(txMock.integrationSyncJob.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          direction: 'PULL',
          recordsProcessed: 15,
          recordsFailed: 0,
          status: 'COMPLETED',
        }),
      }),
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'INTEGRATION_SANDBOX_SYNC',
        entityType: 'INTEGRATION',
        entityId: 'SERP',
      }),
      txMock,
    );
  });

  it('rejects execution if environment or adapter attempts non-sandbox mode', async () => {
    const { service: liveEnvService } = createService('live');
    await expect(liveEnvService.runSandboxSync(adminUser, 'SERP')).rejects.toThrow(ForbiddenException);

    const { service: liveCfgService } = createService('mock', {
      integrationConfig: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: 2,
          providerCode: 'SERP',
          providerName: 'SERP',
          adapterMode: 'LIVE_PRODUCTION',
        }),
      } as never,
    });
    await expect(liveCfgService.runSandboxSync(adminUser, 'SERP')).rejects.toThrow(ForbiddenException);
  });
});
