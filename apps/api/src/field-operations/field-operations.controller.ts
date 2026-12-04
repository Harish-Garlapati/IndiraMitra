import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { z } from 'zod';
import { offlineSyncEventSchema } from '@sakhisetu/validation';
import { PrismaService } from '../database/prisma.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext } from '../common/services/geography-scope.service';
import { SavingsService } from '../savings/savings.service';

const visitSchema = z.object({
  shgId: z.number().int().positive(),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  purpose: z.string().trim().min(4).max(180),
  checklist: z.record(z.boolean()).optional(),
  notes: z.string().max(1000).optional(),
  status: z.enum(['PLANNED', 'COMPLETED']).default('COMPLETED'),
});

const syncBatchSchema = z.object({
  events: z.array(offlineSyncEventSchema).min(1).max(50),
});

const resolveConflictSchema = z.object({
  resolutionStatus: z.enum(['ACCEPTED_CLIENT', 'KEPT_SERVER', 'DISMISSED']),
});

@ApiTags('Field Operations & Offline Sync')
@ApiBearerAuth()
@Controller('field-operations')
export class FieldOperationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly savingsService: SavingsService,
  ) {}

  @RequirePermissions('field:read')
  @Get('dashboard')
  @ApiOperation({ summary: 'Get field officer workspace: assignments, visits, tasks, and offline sync queue' })
  async dashboard(@CurrentUser() user: AuthenticatedContext) {
    const foWhere = user.fieldOfficerId ? { id: user.fieldOfficerId } : undefined;
    const officers = await this.prisma.fieldOfficer.findMany({
      where: foWhere,
      include: {
        user: { select: { fullName: true, fullNameTe: true, username: true } },
        district: true,
        mandal: true,
        assignments: {
          where: { isActive: true },
          include: {
            village: true,
            shg: {
              include: {
                _count: { select: { memberships: true } },
                savingsAccounts: { where: { accountScope: 'SHG_CORPUS' } },
              },
            },
          },
        },
        visits: { orderBy: { visitDate: 'desc' }, take: 20, include: { shg: { select: { name: true, groupCode: true } } } },
        inspections: { orderBy: { inspectionDate: 'desc' }, take: 10, include: { shg: { select: { name: true } } } },
        tasks: { orderBy: { dueDate: 'asc' } },
        syncEvents: {
          orderBy: { createdAt: 'desc' },
          take: 25,
          include: { conflict: true },
        },
      },
    });

    const openConflicts = await this.prisma.syncConflict.findMany({
      where: { resolutionStatus: 'OPEN' },
      include: { offlineSyncEvent: { include: { fieldOfficer: { include: { user: { select: { fullName: true } } } } } } },
      orderBy: { createdAt: 'desc' },
    });

    return { officers, openConflicts };
  }

  @RequirePermissions('field:sync')
  @Post('visits')
  async logVisit(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(visitSchema)) body: z.infer<typeof visitSchema>,
  ) {
    const fo = await this.prisma.fieldOfficer.findFirst({
      where: user.fieldOfficerId ? { id: user.fieldOfficerId } : undefined,
    });
    if (!fo) throw new NotFoundException('Field officer profile not found');

    return this.prisma.fieldVisit.create({
      data: {
        fieldOfficerId: fo.id,
        shgId: body.shgId,
        visitDate: new Date(body.visitDate),
        purpose: body.purpose,
        checklist: body.checklist || {},
        notes: body.notes || null,
        status: body.status,
        completedAt: body.status === 'COMPLETED' ? new Date() : null,
      },
    });
  }

  @RequirePermissions('field:sync')
  @Post('sync')
  @ApiOperation({
    summary: 'Synchronize offline PWA field entries with duplicate protection and conflict queue',
  })
  async syncOfflineEvents(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(syncBatchSchema)) body: z.infer<typeof syncBatchSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    const fo = await this.prisma.fieldOfficer.findFirst({
      where: user.fieldOfficerId ? { id: user.fieldOfficerId } : undefined,
    });
    if (!fo) throw new NotFoundException('Field officer profile required for offline sync');

    const results: {
      clientEventUuid: string;
      status: 'SYNCED' | 'DUPLICATE_IGNORED' | 'CONFLICT';
      reason?: string;
    }[] = [];

    for (const ev of body.events) {
      const existing = await this.prisma.offlineSyncEvent.findUnique({
        where: { clientEventUuid: ev.clientEventUuid },
      });
      if (existing) {
        results.push({ clientEventUuid: ev.clientEventUuid, status: 'DUPLICATE_IGNORED' });
        continue;
      }

      if (ev.eventType === 'SAVINGS_COLLECTION') {
        const p = ev.payload as {
          shgId: number;
          memberId: number;
          amount: string;
          paymentMethod?: 'CASH' | 'UPI' | 'BANK_TRANSFER';
          transactionReference: string;
          collectionDate?: string;
        };
        const dupRef = await this.prisma.savingsTransaction.findUnique({
          where: { transactionReference: p.transactionReference },
        });
        if (dupRef) {
          const rec = await this.prisma.offlineSyncEvent.create({
            data: {
              clientEventUuid: ev.clientEventUuid,
              fieldOfficerId: fo.id,
              deviceId: ev.deviceId,
              eventType: ev.eventType,
              clientCreatedAt: new Date(ev.clientCreatedAt),
              payload: ev.payload as never,
              syncStatus: 'CONFLICT',
            },
          });
          await this.prisma.syncConflict.create({
            data: {
              offlineSyncEventId: rec.id,
              conflictReason: `Transaction reference ${p.transactionReference} already posted on server.`,
              serverSnapshot: { existingTxNumber: dupRef.transactionNumber, amount: dupRef.amount.toString() },
              resolutionStatus: 'OPEN',
            },
          });
          results.push({
            clientEventUuid: ev.clientEventUuid,
            status: 'CONFLICT',
            reason: `Duplicate reference ${p.transactionReference}`,
          });
          continue;
        }

        await this.savingsService.recordCollection(
          user,
          {
            shgId: Number(p.shgId),
            memberId: Number(p.memberId),
            amount: String(p.amount),
            paymentMethod: p.paymentMethod || 'CASH',
            transactionReference: p.transactionReference,
            collectionDate: p.collectionDate || ev.clientCreatedAt.slice(0, 10),
            remarks: `Offline PWA sync (${ev.deviceId})`,
            idempotencyKey: `SYNC-${ev.clientEventUuid}`,
          },
          req.requestId,
        );
      } else if (ev.eventType === 'FIELD_VISIT') {
        const p = ev.payload as { shgId: number; purpose: string; notes?: string };
        await this.prisma.fieldVisit.create({
          data: {
            fieldOfficerId: fo.id,
            shgId: Number(p.shgId),
            visitDate: new Date(ev.clientCreatedAt),
            purpose: p.purpose || 'Offline field visit',
            notes: p.notes || null,
            status: 'COMPLETED',
            completedAt: new Date(ev.clientCreatedAt),
          },
        });
      }

      await this.prisma.offlineSyncEvent.create({
        data: {
          clientEventUuid: ev.clientEventUuid,
          fieldOfficerId: fo.id,
          deviceId: ev.deviceId,
          eventType: ev.eventType,
          clientCreatedAt: new Date(ev.clientCreatedAt),
          payload: ev.payload as never,
          syncStatus: 'SYNCED',
          syncedAt: new Date(),
        },
      });

      await this.audit.log({
        actorUserId: user.userId,
        actorUsername: user.username,
        action: 'OFFLINE_EVENT_SYNCED',
        entityType: 'OFFLINE_SYNC_EVENT',
        entityId: ev.clientEventUuid,
        requestId: req.requestId,
      });

      results.push({ clientEventUuid: ev.clientEventUuid, status: 'SYNCED' });
    }

    return { processed: results.length, results };
  }

  @RequirePermissions('field:read')
  @Get('conflicts')
  async conflicts() {
    return this.prisma.syncConflict.findMany({
      include: { offlineSyncEvent: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @RequirePermissions('field:manage')
  @Post('conflicts/:id/resolve')
  async resolveConflict(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(resolveConflictSchema)) body: z.infer<typeof resolveConflictSchema>,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const conflict = await tx.syncConflict.update({
        where: { id },
        data: {
          resolutionStatus: body.resolutionStatus,
          resolvedByUserId: user.userId,
          resolvedAt: new Date(),
        },
      });
      await tx.offlineSyncEvent.update({
        where: { id: conflict.offlineSyncEventId },
        data: { syncStatus: body.resolutionStatus === 'KEPT_SERVER' ? 'REJECTED' : 'SYNCED', syncedAt: new Date() },
      });
      return conflict;
    });
  }
}
