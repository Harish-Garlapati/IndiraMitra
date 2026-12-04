import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { ActApprovalDto, ApprovalsService, actApprovalSchema } from './approvals.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Approvals (Maker-Checker)')
@ApiBearerAuth()
@Controller('approvals')
export class ApprovalsController {
  constructor(private readonly approvalsService: ApprovalsService) {}

  @RequirePermissions('approval:read')
  @Get()
  @ApiOperation({ summary: 'List maker-checker approval requests and action history' })
  async list(@CurrentUser() user: AuthenticatedContext, @Query('status') status?: string) {
    return this.approvalsService.list(user, status);
  }

  @RequirePermissions('approval:act')
  @Post(':id/act')
  @ApiOperation({ summary: 'Approve or reject request with strict maker-checker segregation' })
  async act(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(actApprovalSchema)) body: ActApprovalDto,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.approvalsService.act(user, id, body, req.requestId);
  }
}
