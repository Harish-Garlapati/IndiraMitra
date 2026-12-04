import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { createMeetingSchema } from '../../contracts/validation';
import {
  AttendanceDto,
  CreateMeetingDto,
  MeetingsService,
  MinutesDto,
  ResolutionDto,
  attendanceSchema,
  minutesSchema,
  resolutionSchema,
} from './meetings.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Meetings & Governance')
@ApiBearerAuth()
@Controller('meetings')
export class MeetingsController {
  constructor(private readonly meetingsService: MeetingsService) {}

  @RequirePermissions('meeting:read')
  @Get()
  @ApiOperation({ summary: 'List SHG meetings within geographic scope' })
  async list(@CurrentUser() user: AuthenticatedContext, @Query('shgId') shgId?: string) {
    return this.meetingsService.list(user, shgId ? Number(shgId) : undefined);
  }

  @RequirePermissions('meeting:read')
  @Get(':id')
  async findOne(@CurrentUser() user: AuthenticatedContext, @Param('id', ParseIntPipe) id: number) {
    return this.meetingsService.findOne(user, id);
  }

  @RequirePermissions('meeting:manage')
  @Post()
  async create(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(createMeetingSchema)) body: CreateMeetingDto,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.meetingsService.create(user, body, req.requestId);
  }

  @RequirePermissions('meeting:manage')
  @Post(':id/attendance')
  async recordAttendance(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(attendanceSchema)) body: AttendanceDto,
  ) {
    return this.meetingsService.recordAttendance(user, id, body);
  }

  @RequirePermissions('meeting:manage')
  @Post(':id/minutes')
  async addMinutes(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(minutesSchema)) body: MinutesDto,
  ) {
    return this.meetingsService.addMinutes(user, id, body);
  }

  @RequirePermissions('meeting:manage')
  @Post(':id/resolutions')
  async addResolution(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(resolutionSchema)) body: ResolutionDto,
  ) {
    return this.meetingsService.addResolution(user, id, body);
  }
}
