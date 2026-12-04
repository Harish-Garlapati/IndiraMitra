import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import {
  ApplyHistoricalMigrationDto,
  ResolveExceptionDto,
  RunReconciliationDto,
  applyHistoricalMigrationSchema,
  resolveExceptionSchema,
  runReconciliationSchema,
} from './dto/reconciliation.dto';
import { ReconciliationService } from './reconciliation.service';
import { LedgerReconciliationService } from './ledger-reconciliation.service';
import { HistoricalMigrationService } from './historical-migration.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Reconciliation')
@ApiBearerAuth()
@Controller('reconciliation')
export class ReconciliationController {
  constructor(
    private readonly reconciliationService: ReconciliationService,
    private readonly ledgerReconciliationService: LedgerReconciliationService,
    private readonly historicalMigrationService: HistoricalMigrationService,
  ) {}

  @RequirePermissions('payment:reconcile')
  @Get('ledger-audit')
  @ApiOperation({
    summary:
      'Run read-only, non-mutating double-entry GL and subledger reconciliation audit across savings, loans, journals, financial accounts, payments, and reversals',
  })
  async ledgerAudit(@CurrentUser() user: AuthenticatedContext, @Query('shgId') shgId?: string) {
    return this.ledgerReconciliationService.auditLedger(user, shgId ? Number(shgId) : undefined);
  }

  @RequirePermissions('payment:reconcile')
  @Get('historical-dry-run')
  @ApiOperation({
    summary:
      'Generate strictly read-only Phase 4E historical journal reconstruction dry-run manifest (JSON or CSV) with balance comparison; performs zero DB writes',
  })
  async historicalDryRun(
    @Query('format') format?: string,
    @Res({ passthrough: true }) res?: Response,
  ) {
    const manifest = await this.historicalMigrationService.generateDryRunManifest();
    if (format === 'csv' && res) {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="sakhisetu-historical-manifest-${manifest.manifestHash.slice(0, 10)}.csv"`,
      );
      return this.historicalMigrationService.manifestToCsv(manifest);
    }
    return manifest;
  }

  @RequirePermissions('settings:manage')
  @Post('historical-apply')
  @ApiOperation({
    summary:
      'Execute explicitly approved Phase 4E historical journal reconstruction and balance rebuild (requires ALLOW_HISTORICAL_LEDGER_APPLY=true + matching manifestHash)',
  })
  async historicalApply(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(applyHistoricalMigrationSchema)) body: ApplyHistoricalMigrationDto,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.historicalMigrationService.applyApprovedMigration(user, {
      approved: body.approved,
      approvalReference: body.approvalReference,
      expectedManifestHash: body.expectedManifestHash,
      requestId: req.requestId,
    });
  }

  @RequirePermissions('payment:reconcile')
  @Get('runs')
  @ApiOperation({ summary: 'List payment reconciliation runs' })
  async listRuns(@CurrentUser() user: AuthenticatedContext) {
    return this.reconciliationService.listReconciliationRuns(user);
  }

  @RequirePermissions('payment:reconcile')
  @Post('runs')
  @ApiOperation({ summary: 'Run payment reconciliation across date window and flag exceptions' })
  async run(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(runReconciliationSchema)) body: RunReconciliationDto,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.reconciliationService.runReconciliation(user, body.periodStart, body.periodEnd, req.requestId);
  }

  @RequirePermissions('payment:reconcile')
  @Get('exceptions')
  @ApiOperation({ summary: 'List reconciliation exceptions' })
  async listExceptions(@CurrentUser() user: AuthenticatedContext, @Query('status') status?: string) {
    return this.reconciliationService.listExceptions(user, status);
  }

  @RequirePermissions('payment:reconcile')
  @Post('exceptions/:id/resolve')
  @ApiOperation({ summary: 'Resolve or escalate a reconciliation exception' })
  async resolve(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(resolveExceptionSchema)) body: ResolveExceptionDto,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.reconciliationService.resolveException(
      user,
      id,
      body.status,
      body.notes,
      req.requestId,
      body.evidenceRef,
    );
  }
}
