import { Body, Controller, Get, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import {
  CreateVisitDto,
  FieldOperationsService,
  ResolveConflictDto,
  SyncBatchDto,
  resolveConflictSchema,
  syncBatchSchema,
  visitSchema,
} from './field-operations.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Field Operations & Offline Sync')
@ApiBearerAuth()
@Controller('field-operations')
export class FieldOperationsController {
  constructor(private readonly fieldOperationsService: FieldOperationsService) {}

  @RequirePermissions('field:read')
  @Get('dashboard')
  @ApiOperation({ summary: 'Get field officer workspace: assignments, visits, tasks, and offline sync queue' })
  async dashboard(@CurrentUser() user: AuthenticatedContext) {
    return this.fieldOperationsService.getDashboard(user);
  }

  @RequirePermissions('field:sync')
  @Post('visits')
  async logVisit(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(visitSchema)) body: CreateVisitDto,
  ) {
    return this.fieldOperationsService.logVisit(user, body);
  }

  @RequirePermissions('field:sync')
  @Post('sync')
  @ApiOperation({
    summary: 'Synchronize offline PWA field entries with duplicate protection and conflict queue',
  })
  async syncOfflineEvents(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(syncBatchSchema)) body: SyncBatchDto,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.fieldOperationsService.syncOfflineEvents(user, body, req.requestId);
  }

  @RequirePermissions('field:read')
  @Get('conflicts')
  async conflicts(@CurrentUser() user: AuthenticatedContext) {
    return this.fieldOperationsService.listConflicts(user);
  }

  @RequirePermissions('field:manage')
  @Post('conflicts/:id/resolve')
  async resolveConflict(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(resolveConflictSchema)) body: ResolveConflictDto,
  ) {
    return this.fieldOperationsService.resolveConflict(user, id, body);
  }
}
