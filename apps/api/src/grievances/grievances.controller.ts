import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { z } from 'zod';
import { createGrievanceSchema } from '@sakhisetu/validation';
import { PrismaService } from '../database/prisma.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

const assignSchema = z.object({ assignedToUserId: z.number().int().positive() });
const statusSchema = z.object({
  status: z.enum(['ASSIGNED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED']),
  remarks: z.string().trim().min(3).max(1000),
});

@ApiTags('Grievances')
@ApiBearerAuth()
@Controller('grievances')
export class GrievancesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoScope: GeographyScopeService,
    private readonly audit: AuditService,
  ) {}

  @RequirePermissions('grievance:read')
  @Get()
  @ApiOperation({ summary: 'List grievances within geographic scope' })
  async list(@CurrentUser() user: AuthenticatedContext, @Query('status') status?: string) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    return this.prisma.grievance.findMany({
      where: {
        OR: [{ shgId: null }, { shg: scopeWhere }],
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

  @RequirePermissions('grievance:read')
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const g = await this.prisma.grievance.findUnique({
      where: { id },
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

  @RequirePermissions('grievance:create')
  @Post()
  async create(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(createGrievanceSchema)) body: z.infer<typeof createGrievanceSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const grv = await tx.grievance.create({
        data: {
          ticketNumber: `GRV-${Date.now().toString().slice(-8)}`,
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
      await this.audit.log({
        actorUserId: user.userId,
        actorUsername: user.username,
        action: 'GRIEVANCE_CREATED',
        entityType: 'GRIEVANCE',
        entityId: grv.id,
        newValues: { ticketNumber: grv.ticketNumber, priority: grv.priority },
        requestId: req.requestId,
      }, tx);
      return grv;
    });
  }

  @RequirePermissions('grievance:resolve')
  @Post(':id/assign')
  async assign(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(assignSchema)) body: z.infer<typeof assignSchema>,
  ) {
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

  @RequirePermissions('grievance:resolve')
  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(statusSchema)) body: z.infer<typeof statusSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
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
      await this.audit.log({
        actorUserId: user.userId,
        actorUsername: user.username,
        action: `GRIEVANCE_${body.status}`,
        entityType: 'GRIEVANCE',
        entityId: id,
        previousValues: { status: existing.status },
        newValues: { status: body.status },
        reason: body.remarks,
        requestId: req.requestId,
      }, tx);
      return updated;
    });
  }
}
