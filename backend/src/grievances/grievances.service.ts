import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { createGrievanceSchema } from '../../contracts/validation';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

export const assignGrievanceSchema = z.object({ assignedToUserId: z.number().int().positive() });
export const updateGrievanceStatusSchema = z.object({
  status: z.enum(['ASSIGNED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED']),
  remarks: z.string().trim().min(3).max(1000),
});

export type CreateGrievanceDto = z.infer<typeof createGrievanceSchema>;
export type AssignGrievanceDto = z.infer<typeof assignGrievanceSchema>;
export type UpdateGrievanceStatusDto = z.infer<typeof updateGrievanceStatusSchema>;

@Injectable()
export class GrievancesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoScope: GeographyScopeService,
    private readonly audit: AuditService,
  ) {}

  private buildVisibilityWhere(user: AuthenticatedContext) {
    if (this.geoScope.isMemberPortalUserOnly(user)) {
      return {
        OR: [
          { memberId: user.memberId ?? -1 },
          { submittedByUserId: user.userId },
        ],
      };
    }
    const scopeWhere = this.geoScope.buildShgWhere(user);
    if (this.geoScope.hasStatewideAccess(user)) {
      return { OR: [{ shgId: null }, { shg: scopeWhere }] };
    }
    return {
      OR: [{ shg: scopeWhere }, { submittedByUserId: user.userId }],
    };
  }

  async list(user: AuthenticatedContext, status?: string) {
    return this.prisma.grievance.findMany({
      where: {
        ...this.buildVisibilityWhere(user),
        ...(status ? { status } : {}),
      },
      include: {
        shg: { select: { id: true, groupCode: true, name: true } },
        member: { select: { id: true, systemMemberCode: true, fullName: true } },
        assignments: { include: { assignedTo: { select: { id: true, fullName: true, username: true } } } },
        statusHistory: { orderBy: { changedAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(user: AuthenticatedContext, id: number) {
    const g = await this.prisma.grievance.findFirst({
      where: {
        id,
        ...this.buildVisibilityWhere(user),
      },
      include: {
        shg: true,
        member: { select: { id: true, systemMemberCode: true, fullName: true } },
        assignments: { include: { assignedTo: { select: { id: true, fullName: true, username: true } } } },
        statusHistory: { orderBy: { changedAt: 'asc' } },
      },
    });
    if (!g) throw new NotFoundException('Grievance ticket not found');
    return g;
  }

  async create(user: AuthenticatedContext, body: CreateGrievanceDto, requestId?: string) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    if (this.geoScope.isMemberPortalUserOnly(user)) {
      if (body.memberId !== undefined && body.memberId !== user.memberId) {
        throw new ForbiddenException('Members can only submit grievances for themselves');
      }
      if (body.shgId !== undefined) {
        const shg = await this.prisma.shg.findFirst({
          where: { AND: [scopeWhere, { id: body.shgId }] },
          select: { id: true },
        });
        if (!shg) {
          throw new ForbiddenException('Target SHG is outside your authorized scope');
        }
      }
    } else if (!this.geoScope.hasStatewideAccess(user) && body.shgId !== undefined) {
      const shg = await this.prisma.shg.findFirst({
        where: { AND: [scopeWhere, { id: body.shgId }] },
        select: { id: true },
      });
      if (!shg) {
        throw new ForbiddenException('Target SHG is outside your authorized geographic scope');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const grv = await tx.grievance.create({
        data: {
          ticketNumber: `GRV-${crypto.randomUUID().slice(0, 10).toUpperCase()}`,
          shgId: body.shgId ?? null,
          memberId: body.memberId ?? user.memberId ?? null,
          category: body.category,
          priority: body.priority,
          subject: body.subject,
          description: body.description,
          supportingDocRef: body.supportingDocRef ?? null,
          status: 'OPEN',
          submittedByUserId: user.userId,
        },
      });
      await tx.grievanceStatusHistory.create({
        data: {
          grievanceId: grv.id,
          toStatus: 'OPEN',
          changedByUserId: user.userId,
          remarks: 'Ticket logged',
        },
      });
      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: 'GRIEVANCE_CREATED',
          entityType: 'GRIEVANCE',
          entityId: grv.id,
          newValues: { ticketNumber: grv.ticketNumber, priority: grv.priority },
          requestId,
        },
        tx,
      );
      return grv;
    });
  }

  async assign(user: AuthenticatedContext, id: number, body: AssignGrievanceDto) {
    if (!this.geoScope.hasStatewideAccess(user)) {
      const scoped = await this.prisma.grievance.findFirst({
        where: { id, shg: this.geoScope.buildShgWhere(user) },
        select: { id: true },
      });
      if (!scoped) throw new NotFoundException('Grievance ticket not found in your scope');
    }
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.grievance.findUniqueOrThrow({ where: { id } });
      await tx.grievanceAssignment.create({
        data: { grievanceId: id, assignedToUserId: body.assignedToUserId, assignedByUserId: user.userId },
      });
      const updated = await tx.grievance.update({
        where: { id },
        data: { status: existing.status === 'OPEN' ? 'ASSIGNED' : existing.status },
      });
      await tx.grievanceStatusHistory.create({
        data: {
          grievanceId: id,
          fromStatus: existing.status,
          toStatus: updated.status,
          changedByUserId: user.userId,
          remarks: `Assigned to officer user #${body.assignedToUserId}`,
        },
      });
      return updated;
    });
  }

  async updateStatus(
    user: AuthenticatedContext,
    id: number,
    body: UpdateGrievanceStatusDto,
    requestId?: string,
  ) {
    if (!this.geoScope.hasStatewideAccess(user)) {
      const scoped = await this.prisma.grievance.findFirst({
        where: { id, shg: this.geoScope.buildShgWhere(user) },
        select: { id: true },
      });
      if (!scoped) throw new NotFoundException('Grievance ticket not found in your scope');
    }
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.grievance.findUniqueOrThrow({ where: { id } });
      const updated = await tx.grievance.update({
        where: { id },
        data: {
          status: body.status,
          resolvedAt: body.status === 'RESOLVED' || body.status === 'CLOSED' ? new Date() : null,
        },
      });
      await tx.grievanceStatusHistory.create({
        data: {
          grievanceId: id,
          fromStatus: existing.status,
          toStatus: body.status,
          changedByUserId: user.userId,
          remarks: body.remarks,
        },
      });
      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: `GRIEVANCE_${body.status}`,
          entityType: 'GRIEVANCE',
          entityId: id,
          previousValues: { status: existing.status },
          newValues: { status: body.status },
          reason: body.remarks,
          requestId,
        },
        tx,
      );
      return updated;
    });
  }
}
