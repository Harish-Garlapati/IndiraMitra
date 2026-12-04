import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AssessDto,
  EnrollDto,
  TrainingService,
  assessSchema,
  enrollSchema,
} from './training.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Training & Certification')
@ApiBearerAuth()
@Controller('training')
export class TrainingController {
  constructor(private readonly trainingService: TrainingService) {}

  @RequirePermissions('training:read')
  @Get('courses')
  @ApiOperation({ summary: 'List training courses and scheduled batches' })
  async courses() {
    return this.trainingService.listCourses();
  }

  @RequirePermissions('training:read')
  @Get('enrollments')
  async enrollments(@CurrentUser() user: AuthenticatedContext, @Query('memberId') memberId?: string) {
    return this.trainingService.listEnrollments(user, memberId ? Number(memberId) : undefined);
  }

  @RequirePermissions('training:read')
  @Post('enroll')
  async enroll(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(enrollSchema)) body: EnrollDto,
  ) {
    return this.trainingService.enroll(user, body);
  }

  @RequirePermissions('training:manage')
  @Post('assessments')
  @ApiOperation({ summary: 'Record assessment score and issue completion certificate (Authorized trainer/admin only)' })
  async submitAssessment(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(assessSchema)) body: AssessDto,
  ) {
    return this.trainingService.submitAssessment(user, body);
  }
}
