import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { createPaymentSchema } from '@sakhisetu/validation';
import { decimalStringToPaise } from '@sakhisetu/shared-types';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';
import { IdempotencyService } from '../common/services/idempotency.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cryptoService: CryptoService,
    private readonly audit: AuditService,
    private readonly idempotency: IdempotencyService,
    private readonly geoScope: GeographyScopeService,
    private readonly config: ConfigService,
  ) {}

  async listPayments(user: AuthenticatedContext, status?: string) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    return this.prisma.payment.findMany({
      where: {
        OR: [{ shgId: null }, { shg: scopeWhere }],
        ...(status ? { paymentStatus: status } : {}),
      },
      include: {
        shg: { select: { id: true, groupCode: true, name: true } },
        member: { select: { id: true, systemMemberCode: true, fullName: true } },
        receipt: true,
        providerEvents: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async recordPayment(
    user: AuthenticatedContext,
    dto: z.infer<typeof createPaymentSchema>,
    requestId?: string,
  ) {
    const { data, replayed } = await this.idempotency.checkOrExecute(
      dto.idempotencyKey,
      'POST /api/v1/payments',
      dto,
      async () => {
        const dupRef = await this.prisma.payment.findUnique({
          where: { paymentReference: dto.paymentReference },
        });
        if (dupRef) {
          throw new ConflictException(`Payment reference "${dto.paymentReference}" already recorded`);
        }

        return this.prisma.$transaction(async (tx) => {
          const paymentNumber = `PAY-${Date.now().toString().slice(-8)}-${Math.floor(Math.random() * 1000)}`;
          // Never auto-confirm UPI/BANK_TRANSFER merely from user entry
          const isCash = dto.paymentMethod === 'CASH';
          const payment = await tx.payment.create({
            data: {
              paymentNumber,
              shgId: dto.shgId ?? null,
              memberId: dto.memberId ?? null,
              purposeType: dto.purposeType,
              purposeRefId: dto.purposeRefId ?? null,
              amount: dto.amount,
              paymentMethod: dto.paymentMethod,
              paymentReference: dto.paymentReference,
              providerName: dto.providerName || 'SANDBOX_UPI',
              paymentStatus: isCash ? 'CASH_RECORDED' : 'RECORDED_PENDING_CONFIRMATION',
              verificationStatus: isCash ? 'PENDING_SUPERVISOR' : 'UNVERIFIED',
              recordedByUserId: user.userId,
            },
          });

          await tx.paymentReference.create({
            data: {
              paymentId: payment.id,
              refType: dto.paymentMethod === 'UPI' ? 'UPI_RRN' : dto.paymentMethod === 'CASH' ? 'RECEIPT' : 'UTR',
              refValue: dto.paymentReference,
            },
          });

          const receiptNumber = `RCPT-PAY-${Date.now().toString().slice(-8)}-${payment.id}`;
          const receipt = await tx.receipt.create({
            data: {
              receiptNumber,
              verificationCode: this.cryptoService.generateReceiptVerificationCode(`${paymentNumber}:${receiptNumber}`),
              receiptType: 'PAYMENT',
              paymentId: payment.id,
              amount: dto.amount,
              issuedByUserId: user.userId,
            },
          });

          await this.audit.log(
            {
              actorUserId: user.userId,
              actorUsername: user.username,
              action: 'PAYMENT_RECORDED',
              entityType: 'PAYMENT',
              entityId: payment.id,
              newValues: {
                paymentNumber,
                paymentReference: dto.paymentReference,
                amount: dto.amount,
                paymentStatus: payment.paymentStatus,
              },
              requestId,
            },
            tx,
          );

          return { payment, receipt };
        });
      },
    );
    return { ...data, idempotentReplay: replayed };
  }

  async handleWebhook(
    payload: {
      providerName: string;
      providerEventId: string;
      eventType: string;
      paymentRef: string;
      amount: string;
      providerReference?: string;
    },
    signatureHeader?: string,
    requestId?: string,
  ) {
    // Verify HMAC signature if provided
    if (signatureHeader) {
      const secret = this.config.getOrThrow<string>('WEBHOOK_SIMULATION_SECRET');
      const expected = crypto
        .createHmac('sha256', secret)
        .update(JSON.stringify(payload))
        .digest('hex');
      if (signatureHeader !== expected) {
        throw new BadRequestException('Invalid sandbox webhook HMAC signature');
      }
    }

    const dupEvent = await this.prisma.paymentProviderEvent.findUnique({
      where: { providerEventId: payload.providerEventId },
    });
    if (dupEvent) {
      throw new ConflictException(`Duplicate webhook event "${payload.providerEventId}" rejected`);
    }

    const receivedPaise = decimalStringToPaise(payload.amount);

    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { paymentReference: payload.paymentRef },
      });

      const event = await tx.paymentProviderEvent.create({
        data: {
          paymentId: payment?.id ?? null,
          providerName: payload.providerName,
          providerEventId: payload.providerEventId,
          eventType: payload.eventType,
          paymentRef: payload.paymentRef,
          amount: payload.amount,
          payload: payload as never,
          processed: Boolean(payment),
        },
      });

      if (!payment) {
        const exception = await tx.reconciliationException.create({
          data: {
            exceptionType: 'UNMATCHED_PAYMENT',
            paymentRef: payload.paymentRef,
            expectedAmount: '0.00',
            receivedAmount: payload.amount,
            status: 'OPEN',
            resolutionNotes: `Sandbox webhook ${payload.providerEventId} received for unknown reference ${payload.paymentRef}`,
          },
        });
        await this.audit.log(
          {
            actorUsername: `webhook:${payload.providerName}`,
            action: 'WEBHOOK_UNMATCHED_EXCEPTION',
            entityType: 'RECONCILIATION_EXCEPTION',
            entityId: exception.id,
            newValues: { paymentRef: payload.paymentRef, amount: payload.amount },
            requestId,
          },
          tx,
        );
        return { matched: false, event, exception };
      }

      const expectedPaise = decimalStringToPaise(payment.amount.toString());
      if (expectedPaise !== receivedPaise) {
        await tx.payment.update({
          where: { id: payment.id },
          data: { paymentStatus: 'AMOUNT_MISMATCH', verificationStatus: 'DISPUTED' },
        });
        const exception = await tx.reconciliationException.create({
          data: {
            exceptionType: 'AMOUNT_DIFF',
            paymentRef: payload.paymentRef,
            expectedAmount: payment.amount.toString(),
            receivedAmount: payload.amount,
            status: 'OPEN',
            resolutionNotes: `Expected ${payment.amount.toString()} vs provider event ${payload.amount}`,
          },
        });
        return { matched: true, amountMismatch: true, event, exception };
      }

      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          providerReference: payload.providerReference || payload.providerEventId,
          paymentStatus: payload.eventType === 'PAYMENT_CAPTURED' ? 'CONFIRMED' : 'FAILED',
          verificationStatus: payload.eventType === 'PAYMENT_CAPTURED' ? 'VERIFIED' : 'REJECTED',
          confirmedAt: payload.eventType === 'PAYMENT_CAPTURED' ? new Date() : null,
        },
      });

      await this.audit.log(
        {
          actorUsername: `webhook:${payload.providerName}`,
          action: 'WEBHOOK_PAYMENT_CONFIRMED',
          entityType: 'PAYMENT',
          entityId: payment.id,
          newValues: { status: updatedPayment.paymentStatus, providerEventId: payload.providerEventId },
          requestId,
        },
        tx,
      );

      return { matched: true, payment: updatedPayment, event };
    });
  }
}
