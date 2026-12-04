import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { offlineSyncEventSchema } from '../../contracts/validation';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';
import { SavingsService } from '../savings/savings.service';

export const visitSchema = z.object({
  shgId: z.number().int().positive(),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  purpose: z.string().trim().min(4).max(180),
  checklist: z.record(z.boolean()).optional(),
  notes: z.string().max(1000).optional(),
  status: z.enum(['PLANNED', 'COMPLETED']).default('COMPLETED'),
});

export const syncBatchSchema = z.object({
  events: z.array(offlineSyncEventSchema).min(1).max(50),
});

export const resolveConflictSchema = z.object({
  resolutionStatus: z.enum(['ACCEPTED_CLIENT', 'KEPT_SERVER', 'DISMISSED']),
});

export type CreateVisitDto = z.infer<typeof visitSchema>;
export type SyncBatchDto = z.infer<typeof syncBatchSchema>;
export type ResolveConflictDto = z.infer<typeof resolveConflictSchema>;

@Injectable()
export class FieldOperationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly savingsService: SavingsService,
    private readonly geoScope: GeographyScopeService,
  ) {}

  async getDashboard(user: AuthenticatedContext) {
    const foWhere = this.geoScope.buildFieldOfficerWhere(user);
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
        visits: {
          orderBy: { visitDate: 'desc' },
          take: 20,
          include: { shg: { select: { name: true, groupCode: true } } },
        },
        inspections: {
          orderBy: { inspectionDate: 'desc' },
          take: 10,
          include: { shg: { select: { name: true } } },
        },
        tasks: { orderBy: { dueDate: 'asc' } },
        syncEvents: {
          orderBy: { createdAt: 'desc' },
          take: 25,
          include: { conflict: true },
        },
      },
    });

    const openConflicts = await this.prisma.syncConflict.findMany({
      where: {
        resolutionStatus: 'OPEN',
        ...(this.geoScope.hasStatewideAccess(user)
          ? {}
          : { offlineSyncEvent: { fieldOfficer: foWhere } }),
      },
      include: {
        offlineSyncEvent: {
          include: { fieldOfficer: { include: { user: { select: { fullName: true } } } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { officers, openConflicts };
  }

  async logVisit(user: AuthenticatedContext, body: CreateVisitDto) {
    if (!user.fieldOfficerId) {
      throw new ForbiddenException('Authenticated user does not have an assigned Field Officer profile');
    }
    const fo = await this.prisma.fieldOfficer.findUnique({
      where: { id: user.fieldOfficerId },
      select: { id: true },
    });
    if (!fo) throw new NotFoundException('Field officer profile not found');

    const scopeWhere = this.geoScope.buildShgWhere(user);
    const scopedShg = await this.prisma.shg.findFirst({
      where: { AND: [scopeWhere, { id: body.shgId }] },
      select: { id: true },
    });
    if (!scopedShg) {
      throw new ForbiddenException('Target SHG is outside your authorized geographic scope');
    }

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

  async syncOfflineEvents(user: AuthenticatedContext, body: SyncBatchDto, requestId?: string) {
    if (!user.fieldOfficerId) {
      throw new ForbiddenException('Authenticated user does not have an assigned Field Officer profile for sync');
    }
    const fo = await this.prisma.fieldOfficer.findUnique({
      where: { id: user.fieldOfficerId },
      select: { id: true },
    });
    if (!fo) throw new NotFoundException('Field officer profile required for offline sync');

    const scopeWhere = this.geoScope.buildShgWhere(user);
    const results: {
      clientEventUuid: string;
      status: 'SYNCED' | 'DUPLICATE_IGNORED' | 'CONFLICT' | 'FAILED';
      reason?: string;
    }[] = [];

    for (const ev of body.events) {
      const existing = await this.prisma.offlineSyncEvent.findUnique({
        where: { clientEventUuid: ev.clientEventUuid },
      });
      if (existing) {
        if (existing.syncStatus === 'CONFLICT') {
          results.push({
            clientEventUuid: ev.clientEventUuid,
            status: 'CONFLICT',
            reason: 'Event has an unresolved server conflict',
          });
        } else if (existing.syncStatus === 'REJECTED') {
          results.push({
            clientEventUuid: ev.clientEventUuid,
            status: 'CONFLICT',
            reason: 'Event was rejected during conflict resolution',
          });
        } else {
          results.push({ clientEventUuid: ev.clientEventUuid, status: 'DUPLICATE_IGNORED' });
        }
        continue;
      }

      try {
        if (ev.eventType === 'SAVINGS_COLLECTION') {
          const p = ev.payload as {
            shgId: number;
            memberId: number;
            amount: string;
            paymentMethod?: 'CASH' | 'UPI' | 'BANK_TRANSFER';
            transactionReference: string;
            collectionDate?: string;
          };

          const syncIdemKey = `SYNC-${ev.clientEventUuid}`;
          const priorIdem = this.prisma.idempotencyRecord?.findUnique
            ? await this.prisma.idempotencyRecord.findUnique({
                where: { idempotencyKey: syncIdemKey },
                select: { responseCode: true },
              })
            : null;
          const alreadyPostedByThisEvent = priorIdem?.responseCode === 201;

          if (!alreadyPostedByThisEvent) {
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
                  serverSnapshot: {
                    existingTxNumber: dupRef.transactionNumber,
                    amount: dupRef.amount.toString(),
                  },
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
                idempotencyKey: syncIdemKey,
              },
              requestId,
            );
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
        } else if (ev.eventType === 'FIELD_VISIT') {
          const p = ev.payload as { shgId: number; purpose: string; notes?: string };
          const visitShg = await this.prisma.shg.findFirst({
            where: { AND: [scopeWhere, { id: Number(p.shgId) }] },
            select: { id: true },
          });
          if (!visitShg) {
            throw new ForbiddenException('Offline visit SHG is outside your authorized geographic scope');
          }

          await this.prisma.$transaction(async (tx) => {
            await tx.fieldVisit.create({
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
            await tx.offlineSyncEvent.create({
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
          });
        }

        await this.audit.log({
          actorUserId: user.userId,
          actorUsername: user.username,
          action: 'OFFLINE_EVENT_SYNCED',
          entityType: 'OFFLINE_SYNC_EVENT',
          entityId: ev.clientEventUuid,
          requestId,
        });

        results.push({ clientEventUuid: ev.clientEventUuid, status: 'SYNCED' });
      } catch (err: unknown) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          results.push({ clientEventUuid: ev.clientEventUuid, status: 'DUPLICATE_IGNORED' });
          continue;
        }
        results.push({
          clientEventUuid: ev.clientEventUuid,
          status: 'FAILED',
          reason: err instanceof Error ? err.message : 'Offline event processing failed',
        });
      }
    }

    return { processed: results.length, results };
  }

  async listConflicts(user: AuthenticatedContext) {
    const foWhere = this.geoScope.buildFieldOfficerWhere(user);
    return this.prisma.syncConflict.findMany({
      where: this.geoScope.hasStatewideAccess(user)
        ? undefined
        : { offlineSyncEvent: { fieldOfficer: foWhere } },
      include: { offlineSyncEvent: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async resolveConflict(user: AuthenticatedContext, id: number, body: ResolveConflictDto) {
    const foWhere = this.geoScope.buildFieldOfficerWhere(user);
    const existing = await this.prisma.syncConflict.findFirst({
      where: {
        id,
        ...(this.geoScope.hasStatewideAccess(user) ? {} : { offlineSyncEvent: { fieldOfficer: foWhere } }),
      },
      include: { offlineSyncEvent: true },
    });
    if (!existing) {
      throw new NotFoundException('Sync conflict not found within your scope');
    }
    if (existing.resolutionStatus !== 'OPEN') {
      throw new ConflictException(`Sync conflict is already resolved (${existing.resolutionStatus})`);
    }

    const ev = existing.offlineSyncEvent;
    if (body.resolutionStatus === 'ACCEPTED_CLIENT') {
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
          throw new ConflictException(
            `Cannot accept client savings conflict while transaction reference "${p.transactionReference}" exists on server. Choose KEPT_SERVER or DISMISSED.`,
          );
        }
        await this.savingsService.recordCollection(user, {
          shgId: Number(p.shgId),
          memberId: Number(p.memberId),
          amount: String(p.amount),
          paymentMethod: p.paymentMethod || 'CASH',
          transactionReference: p.transactionReference,
          collectionDate: p.collectionDate || ev.clientCreatedAt.toISOString().slice(0, 10),
          remarks: `Conflict resolution applied (${ev.deviceId})`,
          idempotencyKey: `SYNC-${ev.clientEventUuid}`,
        });
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const claim = await tx.syncConflict.updateMany({
        where: { id, resolutionStatus: 'OPEN' },
        data: {
          resolutionStatus: body.resolutionStatus,
          resolvedByUserId: user.userId,
          resolvedAt: new Date(),
        },
      });
      if (claim.count === 0) {
        throw new ConflictException('Sync conflict was already resolved concurrently');
      }

      if (body.resolutionStatus === 'ACCEPTED_CLIENT' && ev.eventType === 'FIELD_VISIT') {
        const p = ev.payload as { shgId: number; purpose: string; notes?: string };
        await tx.fieldVisit.create({
          data: {
            fieldOfficerId: ev.fieldOfficerId,
            shgId: Number(p.shgId),
            visitDate: ev.clientCreatedAt,
            purpose: p.purpose || 'Offline field visit (conflict accepted)',
            notes: p.notes || null,
            status: 'COMPLETED',
            completedAt: ev.clientCreatedAt,
          },
        });
      }

      await tx.offlineSyncEvent.update({
        where: { id: ev.id },
        data: {
          syncStatus: body.resolutionStatus === 'ACCEPTED_CLIENT' ? 'SYNCED' : 'REJECTED',
          syncedAt: body.resolutionStatus === 'ACCEPTED_CLIENT' ? new Date() : null,
        },
      });

      return tx.syncConflict.findUniqueOrThrow({ where: { id } });
    });
  }
}
