import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { createMeetingSchema } from '../../contracts/validation';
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
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const shg = await this.prisma.shg.findFirst({
      where: { AND: [scopeWhere, { id: body.shgId }] },
      select: { id: true },
    });
    if (!shg) {
      throw new ForbiddenException('Target SHG is outside your authorized geographic scope');
    }

    const meeting = await this.prisma.meeting.create({
      data: {
        meetingCode: `MTG-${crypto.randomUUID().slice(0, 10).toUpperCase()}`,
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

  async recordAttendance(user: AuthenticatedContext, id: number, body: AttendanceDto) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const meeting = await this.prisma.meeting.findFirst({
      where: { id, shg: scopeWhere },
      select: { id: true, shgId: true },
    });
    if (!meeting) throw new NotFoundException('Meeting not found in scope');

    const memberIds = body.records.map((r) => r.memberId);
    const memberships = await this.prisma.shgMembership.findMany({
      where: { shgId: meeting.shgId, memberId: { in: memberIds }, status: 'ACTIVE' },
      select: { memberId: true },
    });
    const allowedSet = new Set(memberships.map((m) => m.memberId));
    if (memberIds.some((mid) => !allowedSet.has(mid))) {
      throw new ForbiddenException('All attendance records must belong to active members of this SHG');
    }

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
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const meeting = await this.prisma.meeting.findFirst({
      where: { id, shg: scopeWhere },
      select: { id: true },
    });
    if (!meeting) throw new NotFoundException('Meeting not found in scope');

    return this.prisma.meetingMinute.create({
      data: { meetingId: id, summary: body.summary, recordedByUserId: user.userId },
    });
  }

  async addResolution(user: AuthenticatedContext, id: number, body: ResolutionDto) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const meeting = await this.prisma.meeting.findFirst({
      where: { id, shg: scopeWhere },
      select: { id: true },
    });
    if (!meeting) throw new NotFoundException('Meeting not found in scope');

    return this.prisma.$transaction(async (tx) => {
      const resolution = await tx.meetingResolution.create({
        data: {
          meetingId: id,
          resolutionNumber: `RES-${id}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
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
