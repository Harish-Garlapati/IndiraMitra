import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { z } from 'zod';
import { PaymentsService } from './payments.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

const runRecSchema = z.object({
  periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const resolveExcSchema = z.object({
  status: z.enum(['RESOLVED', 'ESCALATED']),
  notes: z.string().trim().min(5).max(1000),
});

@ApiTags('Reconciliation')
@ApiBearerAuth()
@Controller('reconciliation')
export class ReconciliationController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @RequirePermissions('payment:reconcile')
  @Get('runs')
  @ApiOperation({ summary: 'List payment reconciliation runs' })
  async listRuns() {
    return this.paymentsService.listReconciliationRuns();
  }

  @RequirePermissions('payment:reconcile')
  @Post('runs')
  @ApiOperation({ summary: 'Run payment reconciliation across date window and flag exceptions' })
  async run(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(runRecSchema)) body: z.infer<typeof runRecSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.paymentsService.runReconciliation(user, body.periodStart, body.periodEnd, req.requestId);
  }

  @RequirePermissions('payment:reconcile')
  @Get('exceptions')
  @ApiOperation({ summary: 'List reconciliation exceptions' })
  async listExceptions(@Query('status') status?: string) {
    return this.paymentsService.listExceptions(status);
  }

  @RequirePermissions('payment:reconcile')
  @Post('exceptions/:id/resolve')
  @ApiOperation({ summary: 'Resolve or escalate a reconciliation exception' })
  async resolve(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(resolveExcSchema)) body: z.infer<typeof resolveExcSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.paymentsService.resolveException(user, id, body.status, body.notes, req.requestId);
  }
}
