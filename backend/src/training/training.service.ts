import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

export const enrollSchema = z.object({
  courseId: z.number().int().positive(),
  memberId: z.number().int().positive().optional(),
});

export const assessSchema = z.object({
  enrollmentId: z.number().int().positive(),
  score: z.number().int().min(0).max(100),
});

export type EnrollDto = z.infer<typeof enrollSchema>;
export type AssessDto = z.infer<typeof assessSchema>;

@Injectable()
export class TrainingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoScope: GeographyScopeService,
  ) {}

  async listCourses() {
    return this.prisma.trainingCourse.findMany({
      where: { isActive: true },
      include: { sessions: true, _count: { select: { enrollments: true } } },
    });
  }

  async listEnrollments(user: AuthenticatedContext, memberId?: number) {
    if (this.geoScope.isMemberPortalUserOnly(user)) {
      if (memberId !== undefined && memberId !== user.memberId) {
        throw new ForbiddenException('Members can only view their own training enrollments');
      }
      return this.prisma.trainingEnrollment.findMany({
        where: { memberId: user.memberId ?? -1 },
        include: {
          course: true,
          member: { select: { id: true, fullName: true, systemMemberCode: true } },
          assessments: true,
          certificate: true,
        },
        orderBy: { enrolledAt: 'desc' },
      });
    }

    const scopeWhere = this.geoScope.buildShgWhere(user);
    return this.prisma.trainingEnrollment.findMany({
      where: {
        ...(memberId ? { memberId } : {}),
        member: {
          deletedAt: null,
          memberships: { some: { status: 'ACTIVE', shg: scopeWhere } },
        },
      },
      include: {
        course: true,
        member: { select: { id: true, fullName: true, systemMemberCode: true } },
        assessments: true,
        certificate: true,
      },
      orderBy: { enrolledAt: 'desc' },
    });
  }

  async enroll(user: AuthenticatedContext, body: EnrollDto) {
    const memberId = body.memberId ?? user.memberId;
    if (!memberId) return { enrolled: false, message: 'No memberId specified' };

    if (this.geoScope.isMemberPortalUserOnly(user) && memberId !== user.memberId) {
      throw new ForbiddenException('Members can only enroll themselves in courses');
    }

    const scopeWhere = this.geoScope.buildShgWhere(user);
    const scopedMember = await this.prisma.member.findFirst({
      where: {
        id: memberId,
        deletedAt: null,
        memberships: { some: { status: 'ACTIVE', shg: scopeWhere } },
      },
      select: { id: true },
    });
    if (!scopedMember) {
      throw new NotFoundException('Member not found within your authorized scope');
    }

    return this.prisma.trainingEnrollment.upsert({
      where: { courseId_memberId: { courseId: body.courseId, memberId } },
      update: {},
      create: { courseId: body.courseId, memberId, progressPercent: 10, status: 'IN_PROGRESS' },
    });
  }

  async submitAssessment(user: AuthenticatedContext, body: AssessDto) {
    if (!this.geoScope.hasStatewideAccess(user)) {
      const scopeWhere = this.geoScope.buildShgWhere(user);
      const scopedEnr = await this.prisma.trainingEnrollment.findFirst({
        where: {
          id: body.enrollmentId,
          member: { memberships: { some: { status: 'ACTIVE', shg: scopeWhere } } },
        },
        select: { id: true },
      });
      if (!scopedEnr) {
        throw new NotFoundException('Training enrollment not found within your scope');
      }
    }

    const passed = body.score >= 60;
    return this.prisma.$transaction(async (tx) => {
      const enr = await tx.trainingEnrollment.findUniqueOrThrow({ where: { id: body.enrollmentId } });
      const assessment = await tx.trainingAssessment.create({
        data: { enrollmentId: body.enrollmentId, score: body.score, passed },
      });
      await tx.trainingEnrollment.update({
        where: { id: body.enrollmentId },
        data: { progressPercent: passed ? 100 : 75, status: passed ? 'COMPLETED' : 'IN_PROGRESS' },
      });
      let certificate = await tx.certificate.findUnique({ where: { enrollmentId: body.enrollmentId } });
      if (passed && !certificate) {
        certificate = await tx.certificate.create({
          data: {
            certificateNumber: `CERT-SS-${crypto.randomUUID().slice(0, 8).toUpperCase()}-${enr.memberId}`,
            enrollmentId: enr.id,
            memberId: enr.memberId,
          },
        });
      }
      return { assessment, certificate };
    });
  }
}
