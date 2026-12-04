import { ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext } from '../common/services/geography-scope.service';
import { IntegrationAdapter } from './adapters/integration-adapter.interface';
import { SerpAdapter } from './adapters/serp.adapter';
import { MepmaAdapter } from './adapters/mepma.adapter';
import { LokosAdapter } from './adapters/lokos.adapter';
import { StreeNidhiAdapter } from './adapters/stree-nidhi.adapter';
import { BankAdapter } from './adapters/bank.adapter';
import { UpiAdapter } from './adapters/upi.adapter';
import { SmsAdapter } from './adapters/sms.adapter';
import { WhatsappAdapter } from './adapters/whatsapp.adapter';

@Injectable()
export class IntegrationsService {
  private readonly adapters: Map<string, IntegrationAdapter>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
    serpAdapter: SerpAdapter,
    mepmaAdapter: MepmaAdapter,
    lokosAdapter: LokosAdapter,
    streeNidhiAdapter: StreeNidhiAdapter,
    bankAdapter: BankAdapter,
    upiAdapter: UpiAdapter,
    smsAdapter: SmsAdapter,
    whatsappAdapter: WhatsappAdapter,
  ) {
    const registered: IntegrationAdapter[] = [
      serpAdapter,
      mepmaAdapter,
      lokosAdapter,
      streeNidhiAdapter,
      bankAdapter,
      upiAdapter,
      smsAdapter,
      whatsappAdapter,
    ];
    this.adapters = new Map(registered.map((adapter) => [adapter.providerCode, adapter]));
  }

  async list() {
    return this.prisma.integrationConfig.findMany({
      include: {
        jobs: {
          orderBy: { startedAt: 'desc' },
          take: 5,
          include: { logs: { orderBy: { loggedAt: 'desc' }, take: 5 } },
        },
      },
      orderBy: { id: 'asc' },
    });
  }

  getAdapter(providerCode: string): IntegrationAdapter | undefined {
    return this.adapters.get(providerCode.toUpperCase());
  }

  async runSandboxSync(user: AuthenticatedContext, code: string, requestId?: string) {
    const mode = this.config.get<string>('INTEGRATION_MODE') || 'mock';
    if (mode !== 'mock' && mode !== 'sandbox') {
      throw new ForbiddenException('Live external integration execution is disabled in prototype environments.');
    }

    const normalizedCode = code.toUpperCase();
    const cfg = await this.prisma.integrationConfig.findUniqueOrThrow({
      where: { providerCode: normalizedCode },
    });

    if (cfg.adapterMode !== 'MOCK_SANDBOX') {
      throw new ForbiddenException(
        `Adapter ${cfg.providerCode} is not configured for MOCK_SANDBOX execution.`,
      );
    }

    const shgCount = await this.prisma.shg.count();
    const adapter = this.adapters.get(cfg.providerCode);
    const result = adapter
      ? await adapter.executeSandboxSync({
          providerCode: cfg.providerCode,
          providerName: cfg.providerName,
          adapterMode: cfg.adapterMode,
          shgCount,
          requestedByUserId: user.userId,
        })
      : {
          direction: 'PULL' as const,
          recordsProcessed: shgCount,
          recordsFailed: 0,
          summaryMessage: `Sandbox dry-run adapter executed for ${cfg.providerName}. Mode: ${cfg.adapterMode}. No external live government/bank endpoints called.`,
        };

    return this.prisma.$transaction(async (tx) => {
      const job = await tx.integrationSyncJob.create({
        data: {
          integrationConfigId: cfg.id,
          jobCode: `JOB-${cfg.providerCode}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          direction: result.direction,
          recordsProcessed: result.recordsProcessed,
          recordsFailed: result.recordsFailed,
          status: 'COMPLETED',
          completedAt: new Date(),
        },
      });
      await tx.integrationSyncLog.create({
        data: {
          jobId: job.id,
          level: 'INFO',
          message: result.summaryMessage,
        },
      });
      await tx.integrationConfig.update({
        where: { id: cfg.id },
        data: { lastSyncAt: new Date() },
      });
      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: 'INTEGRATION_SANDBOX_SYNC',
          entityType: 'INTEGRATION',
          entityId: cfg.providerCode,
          requestId,
        },
        tx,
      );

      return job;
    });
  }
}
