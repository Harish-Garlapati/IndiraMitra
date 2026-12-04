import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { z } from 'zod';
import { financialAdjustmentSchema, savingsCollectionSchema } from '../../contracts/validation';
import { SavingsService } from './savings.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Savings & Ledger')
@ApiBearerAuth()
@Controller('savings')
export class SavingsController {
  constructor(private readonly savingsService: SavingsService) {}

  @RequirePermissions('savings:read')
  @Get('accounts')
  @ApiOperation({ summary: 'List savings accounts within authorized geographic scope' })
  async listAccounts(@CurrentUser() user: AuthenticatedContext, @Query('shgId') shgId?: string) {
    return this.savingsService.listAccounts(user, shgId ? Number(shgId) : undefined);
  }

  @RequirePermissions('savings:read')
  @Get('ledger/:id')
  @ApiOperation({ summary: 'Get SHG savings ledger, member accounts, schedules, and transactions' })
  async getShgLedger(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) shgId: number,
  ) {
    return this.savingsService.getShgLedger(user, shgId);
  }

  @RequirePermissions('savings:read')
  @Get('member/:memberId')
  @ApiOperation({ summary: 'Get member digital passbook and verifiable receipts' })
  async getMemberPassbook(
    @CurrentUser() user: AuthenticatedContext,
    @Param('memberId', ParseIntPipe) memberId: number,
  ) {
    return this.savingsService.getMemberPassbook(user, memberId);
  }

  @RequirePermissions('savings:collect')
  @Post('collections')
  @ApiOperation({ summary: 'Record a savings collection with idempotency, receipt, and double-entry journal' })
  async recordCollection(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(savingsCollectionSchema))
    body: z.infer<typeof savingsCollectionSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.savingsService.recordCollection(user, body, req.requestId);
  }

  @RequirePermissions('savings:reverse')
  @Post('adjustments')
  @ApiOperation({ summary: 'Post a non-destructive financial reversal or correction entry' })
  async createAdjustment(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(financialAdjustmentSchema))
    body: z.infer<typeof financialAdjustmentSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.savingsService.createAdjustment(user, body, req.requestId);
  }
}
