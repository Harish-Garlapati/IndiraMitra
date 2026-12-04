import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

export interface AuditEntryInput {
  actorUserId?: number | null;
  actorUsername: string;
  action: string;
  entityType: string;
  entityId: string | number;
  previousValues?: unknown;
  newValues?: unknown;
  reason?: string | null;
  requestId?: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditEntryInput, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    await client.auditLog.create({
      data: {
        actorUserId: entry.actorUserId ?? null,
        actorUsername: entry.actorUsername,
        action: entry.action,
        entityType: entry.entityType,
        entityId: String(entry.entityId),
        previousValues: entry.previousValues ? (entry.previousValues as Prisma.InputJsonValue) : Prisma.JsonNull,
        newValues: entry.newValues ? (entry.newValues as Prisma.InputJsonValue) : Prisma.JsonNull,
        reason: entry.reason ?? null,
        requestId: entry.requestId || 'INTERNAL',
        ipAddress: entry.ipAddress ?? null,
        userAgent: entry.userAgent ? entry.userAgent.slice(0, 255) : null,
      },
    });
  }
}
