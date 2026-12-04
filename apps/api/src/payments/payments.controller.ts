import { Body, Controller, Get, Headers, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { z } from 'zod';
import { createPaymentSchema } from '@sakhisetu/validation';
import { PaymentsService } from './payments.service';
import { CurrentUser, Public, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

const webhookSchema = z.object({
  providerName: z.string().trim().min(2).max(80).default('SANDBOX_UPI'),
  providerEventId: z.string().trim().min(4).max(120),
  eventType: z.enum(['PAYMENT_CAPTURED', 'PAYMENT_FAILED']).default('PAYMENT_CAPTURED'),
  paymentRef: z.string().trim().min(4).max(100),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/),
  providerReference: z.string().max(120).optional(),
});

@ApiTags('Payments & Webhooks')
@Controller()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @ApiBearerAuth()
  @RequirePermissions('payment:read')
  @Get('payments')
  @ApiOperation({ summary: 'List payment records and verification statuses' })
  async list(@CurrentUser() user: AuthenticatedContext, @Query('status') status?: string) {
    return this.paymentsService.listPayments(user, status);
  }

  @ApiBearerAuth()
  @RequirePermissions('payment:record')
  @Post('payments')
  @ApiOperation({ summary: 'Record a payment (UPI/Bank/Cash) with idempotency and pending verification' })
  async create(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(createPaymentSchema)) body: z.infer<typeof createPaymentSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.paymentsService.recordPayment(user, body, req.requestId);
  }

  @ApiBearerAuth()
  @RequirePermissions('payment:record')
  @Post('collections')
  @ApiOperation({ summary: 'Record a collection payment entry (alias to POST /payments)' })
  async recordCollectionAlias(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(createPaymentSchema)) body: z.infer<typeof createPaymentSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.paymentsService.recordPayment(user, body, req.requestId);
  }

  @Public()
  @Post('payments/webhook')
  @ApiOperation({ summary: 'Process simulated payment provider webhook with duplicate rejection' })
  async webhook(
    @Body(new ZodValidationPipe(webhookSchema)) body: z.infer<typeof webhookSchema>,
    @Headers('x-webhook-signature') signature?: string,
    @Req() req?: Request & { requestId?: string },
  ) {
    return this.paymentsService.handleWebhook(body, signature, req?.requestId);
  }
}
