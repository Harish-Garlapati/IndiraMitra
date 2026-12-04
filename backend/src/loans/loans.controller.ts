import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { z } from 'zod';
import { loanApplicationSchema, loanRepaymentSchema } from '../../contracts/validation';
import { LoansService } from './loans.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

const approveLoanSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  sanctionedAmount: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  externalSanctionRef: z.string().max(100).optional(),
  remarks: z.string().max(500).optional(),
});

const disburseLoanSchema = z.object({
  mode: z.enum(['BANK_TRANSFER', 'STREE_NIDHI_TRF', 'INTERNAL_CASH']).default('BANK_TRANSFER'),
  disbursementDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

@ApiTags('Loans & EMI')
@ApiBearerAuth()
@Controller('loans')
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  @RequirePermissions('loan:read')
  @Get('applications')
  @ApiOperation({ summary: 'List loan applications within user geographic scope' })
  async listApplications(@CurrentUser() user: AuthenticatedContext, @Query('status') status?: string) {
    return this.loansService.listApplications(user, status);
  }

  @RequirePermissions('loan:apply')
  @Post()
  @ApiOperation({ summary: 'Submit a new SHG/Bank/Stree Nidhi loan application with group resolution' })
  async createLoanAlias(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(loanApplicationSchema)) body: z.infer<typeof loanApplicationSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.loansService.createApplication(user, body, req.requestId);
  }

  @RequirePermissions('loan:apply')
  @Post('applications')
  @ApiOperation({ summary: 'Submit a new loan application' })
  async createApplication(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(loanApplicationSchema)) body: z.infer<typeof loanApplicationSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.loansService.createApplication(user, body, req.requestId);
  }

  @RequirePermissions('loan:approve')
  @Post('applications/:id/approve')
  @ApiOperation({ summary: 'Approve or reject loan application (Maker-Checker enforced)' })
  async approveApplication(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(approveLoanSchema)) body: z.infer<typeof approveLoanSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.loansService.approveApplication(
      user,
      id,
      body.decision,
      body.sanctionedAmount,
      body.externalSanctionRef,
      body.remarks,
      req.requestId,
    );
  }

  @RequirePermissions('loan:read')
  @Get()
  @ApiOperation({ summary: 'List loan accounts with separated principal/interest balances' })
  async listLoans(@CurrentUser() user: AuthenticatedContext, @Query('status') status?: string) {
    return this.loansService.listLoans(user, status);
  }

  @RequirePermissions('loan:read')
  @Get(':id')
  @ApiOperation({ summary: 'Get loan account details, disbursements, schedule, and repayments' })
  async findOne(@CurrentUser() user: AuthenticatedContext, @Param('id') id: string) {
    return this.loansService.findOneLoan(user, id);
  }

  @RequirePermissions('loan:read')
  @Get(':id/schedule')
  @ApiOperation({ summary: 'Get loan EMI schedule with principal/interest split per installment' })
  async getSchedule(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.loansService.getSchedule(user, id);
  }

  @RequirePermissions('loan:disburse')
  @Post(':id/disburse')
  @ApiOperation({ summary: 'Record authorized loan disbursement and generate EMI schedule' })
  async disburse(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(disburseLoanSchema)) body: z.infer<typeof disburseLoanSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.loansService.disburseLoan(user, id, body.mode, body.disbursementDate, req.requestId);
  }

  @RequirePermissions('loan:repay')
  @Post(':id/repayments')
  @ApiOperation({ summary: 'Post loan repayment with fee/interest/principal allocation and receipt' })
  async repay(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(loanRepaymentSchema)) body: z.infer<typeof loanRepaymentSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.loansService.recordRepayment(user, id, body, req.requestId);
  }
}
