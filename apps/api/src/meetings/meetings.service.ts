import { Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { createMeetingSchema } from '@sakhisetu/validation';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

export const attendanceSchema = z.object({
  records: z
    .array(z.object({ memberId: z.number().int().positive(), status: z.enum(['PRESENT', 'ABSENT', 'EXCUSED']) }))
    .min(1),
});

export const minutesSchema = z.object({ summary: z.string().trim().min(5).max(3000) });

export const resolutionSchema = z.object({
  subject: z.string().trim().min(4).max(200),
  decisionText: z.string().trim().min(5).max(2000),
  actionItemTitle: z.string().trim().max(200).optional(),
  actionAssignedTo: z.string().trim().max(120).optional(),
  actionDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type CreateMeetingDto = z.infer<typeof createMeetingSchema>;
export type AttendanceDto = z.infer<typeof attendanceSchema>;
export type MinutesDto = z.infer<typeof minutesSchema>;
export type ResolutionDto = z.infer<typeof resolutionSchema>;

@Injectable()
export class MeetingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoScope: GeographyScopeService,
    private readonly audit: AuditService,
  ) {}

  async list(user: AuthenticatedContext, shgId?: number) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    return this.prisma.meeting.findMany({
      where: {
        shg: scopeWhere,
        ...(shgId ? { shgId } : {}),
      },
      include: {
        shg: { select: { id: true, groupCode: true, name: true } },
        _count: { select: { attendance: true, resolutions: true, actionItems: true } },
      },
      orderBy: { scheduledAt: 'desc' },
    });
  }

  async findOne(user: AuthenticatedContext, id: number) {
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

  async create(user: AuthenticatedContext, body: CreateMeetingDto, requestId?: string) {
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
      requestId,
    });
    return meeting;
  }

  async recordAttendance(id: number, body: AttendanceDto) {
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

  async addMinutes(user: AuthenticatedContext, id: number, body: MinutesDto) {
    return this.prisma.meetingMinute.create({
      data: { meetingId: id, summary: body.summary, recordedByUserId: user.userId },
    });
  }

  async addResolution(id: number, body: ResolutionDto) {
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
