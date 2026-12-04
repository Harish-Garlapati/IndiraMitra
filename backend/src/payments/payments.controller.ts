import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { z } from 'zod';
import { createPaymentSchema } from '../../contracts/validation';
import { PaymentsService } from './payments.service';
import { CurrentUser, Public, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

const webhookSchema = z.object({
  providerName: z.string().trim().min(2).max(80).default('SANDBOX_UPI'),
  providerEventId: z.string().trim().min(4).max(120),
  eventType: z.enum(['PAYMENT_CAPTURED', 'PAYMENT_FAILED']).default('PAYMENT_CAPTURED'),
  paymentRef: z.string().trim().min(4).max(100),
  amount: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/)
    .refine((v) => Number(v) > 0, 'Webhook amount must be greater than zero'),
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
  @ApiOperation({
    summary:
      'Process signed payment provider webhook with mandatory raw-body HMAC-SHA256, anti-replay timestamp, and state-transition guards',
  })
  async webhook(
    @Headers('x-webhook-signature') signature: string | undefined,
    @Headers('x-webhook-timestamp') timestamp: string | undefined,
    @Req() req: RawBodyRequest<Request> & { requestId?: string; body?: unknown },
  ) {
    if (!Buffer.isBuffer(req.rawBody)) {
      throw new BadRequestException('Raw request body buffer is required for webhook signature verification');
    }
    // Verify HMAC and timestamp BEFORE validating JSON body so unauthenticated probes receive 401
    this.paymentsService.verifyWebhookSignature(req.rawBody, signature, timestamp);
    const parsed = webhookSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Webhook validation failed',
        errors: parsed.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
    }
    return this.paymentsService.handleSignedWebhook(
      parsed.data,
      req.rawBody,
      signature,
      timestamp,
      req.requestId,
    );
  }

  @ApiBearerAuth()
  @RequirePermissions('payment:reconcile')
  @Post('payments/sandbox/simulate-webhook')
  @ApiOperation({
    summary: 'Authorized admin/finance sandbox webhook trigger (server-signed, disabled in live mode)',
  })
  async simulateSandboxWebhook(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(webhookSchema)) body: z.infer<typeof webhookSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.paymentsService.simulateAuthorizedSandboxWebhook(user, body, req.requestId);
  }
}
