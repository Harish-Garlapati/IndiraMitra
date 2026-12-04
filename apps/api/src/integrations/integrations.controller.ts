import { Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { PrismaService } from '../database/prisma.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('External Integrations (Mock Sandbox Adapters)')
@ApiBearerAuth()
@Controller('integrations')
export class IntegrationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @RequirePermissions('integration:read')
  @Get()
  @ApiOperation({ summary: 'List integration adapter configurations, sync jobs, and logs (mock sandbox mode)' })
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

  @RequirePermissions('integration:manage')
  @Post(':code/sync-sandbox')
  @ApiOperation({ summary: 'Run sandbox dry-run synchronization for a configured integration adapter' })
  async runSandboxSync(
    @CurrentUser() user: AuthenticatedContext,
    @Param('code') code: string,
    @Req() req: Request & { requestId?: string },
  ) {
    const cfg = await this.prisma.integrationConfig.findUniqueOrThrow({
      where: { providerCode: code.toUpperCase() },
    });

    const shgCount = await this.prisma.shg.count();

    return this.prisma.$transaction(async (tx) => {
      const job = await tx.integrationSyncJob.create({
        data: {
          integrationConfigId: cfg.id,
          jobCode: `JOB-${cfg.providerCode}-${Date.now().toString().slice(-6)}`,
          direction: 'PULL',
          recordsProcessed: shgCount,
          recordsFailed: 0,
          status: 'COMPLETED',
          completedAt: new Date(),
        },
      });
      await tx.integrationSyncLog.create({
        data: {
          jobId: job.id,
          level: 'INFO',
          message: `Sandbox dry-run adapter executed for ${cfg.providerName}. Mode: ${cfg.adapterMode}. No external live government/bank endpoints called.`,
        },
      });
      await tx.integrationConfig.update({
        where: { id: cfg.id },
        data: { lastSyncAt: new Date() },
      });
      await this.audit.log({
        actorUserId: user.userId,
        actorUsername: user.username,
        action: 'INTEGRATION_SANDBOX_SYNC',
        entityType: 'INTEGRATION',
        entityId: cfg.providerCode,
        requestId: req.requestId,
      }, tx);

      return job;
    });
  }
}
