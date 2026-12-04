import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { z } from 'zod';
import { createMeetingSchema } from '@sakhisetu/validation';
import { PrismaService } from '../database/prisma.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

const attendanceSchema = z.object({
  records: z.array(z.object({ memberId: z.number().int().positive(), status: z.enum(['PRESENT', 'ABSENT', 'EXCUSED']) })).min(1),
});

const minutesSchema = z.object({ summary: z.string().trim().min(5).max(3000) });

const resolutionSchema = z.object({
  subject: z.string().trim().min(4).max(200),
  decisionText: z.string().trim().min(5).max(2000),
  actionItemTitle: z.string().trim().max(200).optional(),
  actionAssignedTo: z.string().trim().max(120).optional(),
  actionDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

@ApiTags('Meetings & Governance')
@ApiBearerAuth()
@Controller('meetings')
export class MeetingsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoScope: GeographyScopeService,
    private readonly audit: AuditService,
  ) {}

  @RequirePermissions('meeting:read')
  @Get()
  @ApiOperation({ summary: 'List SHG meetings within geographic scope' })
  async list(@CurrentUser() user: AuthenticatedContext, @Query('shgId') shgId?: string) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    return this.prisma.meeting.findMany({
      where: {
        shg: scopeWhere,
        ...(shgId ? { shgId: Number(shgId) } : {}),
      },
      include: {
        shg: { select: { id: true, groupCode: true, name: true } },
        _count: { select: { attendance: true, resolutions: true, actionItems: true } },
      },
      orderBy: { scheduledAt: 'desc' },
    });
  }

  @RequirePermissions('meeting:read')
  @Get(':id')
  async findOne(@CurrentUser() user: AuthenticatedContext, @Param('id', ParseIntPipe) id: number) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const meeting = await this.prisma.meeting.findFirst({
      where: { id, shg: scopeWhere },
      include: {
        shg: { select: { id: true, groupCode: true, name: true } },
        attendance: { include: { member: { select: { id: true, fullName: true, systemMemberCode: true } } } },
        minutes: true,
        resolutions: { include: { votes: true } },
        actionItems: true,
      },
    });
    if (!meeting) throw new NotFoundException('Meeting not found in scope');
    return meeting;
  }

  @RequirePermissions('meeting:manage')
  @Post()
  async create(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(createMeetingSchema)) body: z.infer<typeof createMeetingSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    const meeting = await this.prisma.meeting.create({
      data: {
        meetingCode: `MTG-${Date.now().toString().slice(-8)}`,
        shgId: body.shgId,
        title: body.title,
        meetingType: body.meetingType,
        scheduledAt: new Date(body.scheduledAt),
        venue: body.venue,
        agenda: body.agenda,
        status: 'SCHEDULED',
        createdByUserId: user.userId,
      },
    });
    await this.audit.log({
      actorUserId: user.userId,
      actorUsername: user.username,
      action: 'MEETING_CREATED',
      entityType: 'MEETING',
      entityId: meeting.id,
      requestId: req.requestId,
    });
    return meeting;
  }

  @RequirePermissions('meeting:manage')
  @Post(':id/attendance')
  async recordAttendance(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(attendanceSchema)) body: z.infer<typeof attendanceSchema>,
  ) {
    return this.prisma.$transaction(async (tx) => {
      for (const rec of body.records) {
        await tx.meetingAttendance.upsert({
          where: { meetingId_memberId: { meetingId: id, memberId: rec.memberId } },
          update: { status: rec.status, markedAt: new Date() },
          create: { meetingId: id, memberId: rec.memberId, status: rec.status },
        });
      }
      await tx.meeting.update({ where: { id }, data: { status: 'COMPLETED' } });
      return { meetingId: id, recorded: body.records.length };
    });
  }

  @RequirePermissions('meeting:manage')
  @Post(':id/minutes')
  async addMinutes(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(minutesSchema)) body: z.infer<typeof minutesSchema>,
  ) {
    return this.prisma.meetingMinute.create({
      data: { meetingId: id, summary: body.summary, recordedByUserId: user.userId },
    });
  }

  @RequirePermissions('meeting:manage')
  @Post(':id/resolutions')
  async addResolution(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(resolutionSchema)) body: z.infer<typeof resolutionSchema>,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const resolution = await tx.meetingResolution.create({
        data: {
          meetingId: id,
          resolutionNumber: `RES-${id}-${Date.now().toString().slice(-5)}`,
          subject: body.subject,
          decisionText: body.decisionText,
          status: 'PASSED',
        },
      });
      let actionItem = null;
      if (body.actionItemTitle) {
        actionItem = await tx.meetingActionItem.create({
          data: {
            meetingId: id,
            title: body.actionItemTitle,
            assignedTo: body.actionAssignedTo || null,
            dueDate: body.actionDueDate ? new Date(body.actionDueDate) : null,
            status: 'OPEN',
          },
        });
      }
      return { resolution, actionItem };
    });
  }
}
