import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { createPaymentSchema } from '@sakhisetu/validation';
import { decimalStringToPaise, paiseToDecimalString } from '@sakhisetu/shared-types';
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
      const secret = this.config.get<string>('WEBHOOK_SIMULATION_SECRET') || 'dev-webhook-secret';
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

  async runReconciliation(
    user: AuthenticatedContext,
    periodStart: string,
    periodEnd: string,
    requestId?: string,
  ) {
    const start = new Date(periodStart);
    const end = new Date(periodEnd);
    end.setHours(23, 59, 59, 999);

    const payments = await this.prisma.payment.findMany({
      where: { createdAt: { gte: start, lte: end } },
    });

    const events = await this.prisma.paymentProviderEvent.findMany({
      where: { receivedAt: { gte: start, lte: end } },
    });

    let expectedPaise = 0n;
    let recordedPaise = 0n;
    let confirmedPaise = 0n;
    let matchedCount = 0;
    let exceptionCount = 0;

    return this.prisma.$transaction(async (tx) => {
      const run = await tx.paymentReconciliationRun.create({
        data: {
          runNumber: `REC-${Date.now().toString().slice(-8)}`,
          periodStart: start,
          periodEnd: end,
          expectedTotal: '0.00',
          recordedTotal: '0.00',
          confirmedTotal: '0.00',
          varianceAmount: '0.00',
          runByUserId: user.userId,
        },
      });

      for (const p of payments) {
        const pAmt = decimalStringToPaise(p.amount.toString());
        expectedPaise += pAmt;
        recordedPaise += pAmt;
        const isConfirmed = p.paymentStatus === 'CONFIRMED' || p.paymentStatus === 'CASH_RECORDED';
        const cAmt = isConfirmed ? pAmt : 0n;
        confirmedPaise += cAmt;
        const diff = pAmt - cAmt;

        if (diff === 0n) matchedCount++;
        else exceptionCount++;

        await tx.reconciliationItem.create({
          data: {
            reconciliationRunId: run.id,
            paymentId: p.id,
            expectedAmount: paiseToDecimalString(pAmt),
            recordedAmount: paiseToDecimalString(pAmt),
            confirmedAmount: paiseToDecimalString(cAmt),
            difference: paiseToDecimalString(diff),
            status: diff === 0n ? 'MATCHED' : 'UNMATCHED',
          },
        });

        if (diff !== 0n) {
          const existingExc = await tx.reconciliationException.findFirst({
            where: { paymentRef: p.paymentReference, status: 'OPEN' },
          });
          if (!existingExc) {
            await tx.reconciliationException.create({
              data: {
                reconciliationRunId: run.id,
                exceptionType: 'UNCONFIRMED',
                paymentRef: p.paymentReference,
                expectedAmount: paiseToDecimalString(pAmt),
                receivedAmount: paiseToDecimalString(cAmt),
                status: 'OPEN',
                resolutionNotes: `Pending confirmation for ${p.paymentNumber}`,
              },
            });
          }
        }
      }

      // Flag orphan provider events not tied to any payment
      for (const ev of events) {
        if (!ev.paymentId) {
          exceptionCount++;
          const evAmt = decimalStringToPaise(ev.amount.toString());
          confirmedPaise += evAmt;
          const existingExc = await tx.reconciliationException.findFirst({
            where: { paymentRef: ev.paymentRef || ev.providerEventId, status: 'OPEN' },
          });
          if (!existingExc) {
            await tx.reconciliationException.create({
              data: {
                reconciliationRunId: run.id,
                exceptionType: 'UNMATCHED_PAYMENT',
                paymentRef: ev.paymentRef || ev.providerEventId,
                expectedAmount: '0.00',
                receivedAmount: paiseToDecimalString(evAmt),
                status: 'OPEN',
                resolutionNotes: 'Orphan provider event with no matching payment record',
              },
            });
          }
        }
      }

      const variance = expectedPaise - confirmedPaise;
      const updatedRun = await tx.paymentReconciliationRun.update({
        where: { id: run.id },
        data: {
          expectedTotal: paiseToDecimalString(expectedPaise),
          recordedTotal: paiseToDecimalString(recordedPaise),
          confirmedTotal: paiseToDecimalString(confirmedPaise),
          varianceAmount: paiseToDecimalString(variance),
          matchedCount,
          exceptionCount,
        },
        include: { items: true, exceptions: true },
      });

      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: 'RECONCILIATION_RUN_EXECUTED',
          entityType: 'RECONCILIATION_RUN',
          entityId: run.id,
          newValues: {
            runNumber: run.runNumber,
            matchedCount,
            exceptionCount,
            varianceAmount: paiseToDecimalString(variance),
          },
          requestId,
        },
        tx,
      );

      return updatedRun;
    });
  }

  async listReconciliationRuns() {
    return this.prisma.paymentReconciliationRun.findMany({
      include: {
        _count: { select: { items: true, exceptions: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
  }

  async listExceptions(status?: string) {
    return this.prisma.reconciliationException.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  async resolveException(
    user: AuthenticatedContext,
    id: number,
    status: 'RESOLVED' | 'ESCALATED',
    notes: string,
    requestId?: string,
  ) {
    const exc = await this.prisma.reconciliationException.findUnique({ where: { id } });
    if (!exc) throw new NotFoundException('Reconciliation exception not found');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.reconciliationException.update({
        where: { id },
        data: {
          status,
          resolutionNotes: notes,
          resolvedByUserId: user.userId,
          resolvedAt: new Date(),
        },
      });
      await this.audit.log(
        {
          actorUserId: user.userId,
          actorUsername: user.username,
          action: `RECONCILIATION_EXCEPTION_${status}`,
          entityType: 'RECONCILIATION_EXCEPTION',
          entityId: id,
          reason: notes,
          requestId,
        },
        tx,
      );
      return updated;
    });
  }
}
