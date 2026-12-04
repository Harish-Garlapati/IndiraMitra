import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

const enrollSchema = z.object({
  courseId: z.number().int().positive(),
  memberId: z.number().int().positive().optional(),
});

const assessSchema = z.object({
  enrollmentId: z.number().int().positive(),
  score: z.number().int().min(0).max(100),
});

@ApiTags('Training & Certification')
@ApiBearerAuth()
@Controller('training')
export class TrainingController {
  constructor(private readonly prisma: PrismaService) {}

  @RequirePermissions('training:read')
  @Get('courses')
  @ApiOperation({ summary: 'List training courses and scheduled batches' })
  async courses() {
    return this.prisma.trainingCourse.findMany({
      where: { isActive: true },
      include: { sessions: true, _count: { select: { enrollments: true } } },
    });
  }

  @RequirePermissions('training:read')
  @Get('enrollments')
  async enrollments(@CurrentUser() user: AuthenticatedContext, @Query('memberId') memberId?: string) {
    const targetMemberId = memberId ? Number(memberId) : user.memberId ?? undefined;
    return this.prisma.trainingEnrollment.findMany({
      where: targetMemberId ? { memberId: targetMemberId } : undefined,
      include: {
        course: true,
        member: { select: { id: true, fullName: true, systemMemberCode: true } },
        assessments: true,
        certificate: true,
      },
      orderBy: { enrolledAt: 'desc' },
    });
  }

  @RequirePermissions('training:read')
  @Post('enroll')
  async enroll(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(enrollSchema)) body: z.infer<typeof enrollSchema>,
  ) {
    const memberId = body.memberId || user.memberId;
    if (!memberId) return { enrolled: false, message: 'No memberId specified' };
    return this.prisma.trainingEnrollment.upsert({
      where: { courseId_memberId: { courseId: body.courseId, memberId } },
      update: {},
      create: { courseId: body.courseId, memberId, progressPercent: 10, status: 'IN_PROGRESS' },
    });
  }

  @RequirePermissions('training:read')
  @Post('assessments')
  async submitAssessment(@Body(new ZodValidationPipe(assessSchema)) body: z.infer<typeof assessSchema>) {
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
            certificateNumber: `CERT-SS-${Date.now().toString().slice(-6)}-${enr.memberId}`,
            enrollmentId: enr.id,
            memberId: enr.memberId,
          },
        });
      }
      return { assessment, certificate };
    });
  }
}
