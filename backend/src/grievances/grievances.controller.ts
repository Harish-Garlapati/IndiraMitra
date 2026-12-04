import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { createGrievanceSchema } from '../../contracts/validation';
import {
  AssignGrievanceDto,
  CreateGrievanceDto,
  GrievancesService,
  UpdateGrievanceStatusDto,
  assignGrievanceSchema,
  updateGrievanceStatusSchema,
} from './grievances.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Grievances')
@ApiBearerAuth()
@Controller('grievances')
export class GrievancesController {
  constructor(private readonly grievancesService: GrievancesService) {}

  @RequirePermissions('grievance:read')
  @Get()
  @ApiOperation({ summary: 'List grievances within geographic scope' })
  async list(@CurrentUser() user: AuthenticatedContext, @Query('status') status?: string) {
    return this.grievancesService.list(user, status);
  }

  @RequirePermissions('grievance:read')
  @Get(':id')
  async findOne(@CurrentUser() user: AuthenticatedContext, @Param('id', ParseIntPipe) id: number) {
    return this.grievancesService.findOne(user, id);
  }

  @RequirePermissions('grievance:create')
  @Post()
  async create(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(createGrievanceSchema)) body: CreateGrievanceDto,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.grievancesService.create(user, body, req.requestId);
  }

  @RequirePermissions('grievance:resolve')
  @Post(':id/assign')
  async assign(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(assignGrievanceSchema)) body: AssignGrievanceDto,
  ) {
    return this.grievancesService.assign(user, id, body);
  }

  @RequirePermissions('grievance:resolve')
  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateGrievanceStatusSchema)) body: UpdateGrievanceStatusDto,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.grievancesService.updateStatus(user, id, body, req.requestId);
  }
}
