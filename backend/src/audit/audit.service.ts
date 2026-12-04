import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

export interface AuditLogQuery {
  entityType?: string;
  action?: string;
  limit?: number;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async listLogs(query: AuditLogQuery = {}) {
    const take = Math.min(200, Math.max(1, query.limit && !Number.isNaN(query.limit) ? query.limit : 100));
    return this.prisma.auditLog.findMany({
      where: {
        ...(query.entityType ? { entityType: query.entityType } : {}),
        ...(query.action ? { action: { contains: query.action } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }
}
