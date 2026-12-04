import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import * as crypto from 'node:crypto';
import { z } from 'zod';
import { createPaymentSchema } from '../../contracts/validation';
import { decimalStringToPaise } from '../../contracts/shared-types';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';
import { IdempotencyService } from '../common/services/idempotency.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

export interface WebhookEventInput {
  providerName: string;
  providerEventId: string;
  eventType: 'PAYMENT_CAPTURED' | 'PAYMENT_FAILED';
  paymentRef: string;
  amount: string;
  providerReference?: string;
}

const MUTABLE_PAYMENT_STATUSES = ['RECORDED_PENDING_CONFIRMATION'] as const;
const MAX_WEBHOOK_AGE_MS = 5 * 60 * 1000;
const MAX_FUTURE_SKEW_MS = 60 * 1000;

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
    const isStatewide = this.geoScope.hasStatewideAccess(user);
    const isOrdinaryMember = this.geoScope.isOrdinaryMemberOnly(user);
    return this.prisma.payment.findMany({
      where: {
        ...(isStatewide
          ? { OR: [{ shgId: null }, { shg: scopeWhere }] }
          : {
              shg: scopeWhere,
              ...(isOrdinaryMember ? { memberId: user.memberId ?? -1 } : {}),
            }),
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
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const isStatewide = this.geoScope.hasStatewideAccess(user);

    if (this.geoScope.isOrdinaryMemberOnly(user)) {
      if (!user.memberId || (dto.memberId !== undefined && dto.memberId !== user.memberId)) {
        throw new ForbiddenException('Members can only record payments for themselves');
      }
    }

    if (!isStatewide) {
      if (!dto.shgId) {
        throw new ForbiddenException('SHG identifier is required within your geographic scope');
      }
      if (dto.memberId) {
        const membership = await this.prisma.shgMembership.findFirst({
          where: { shgId: dto.shgId, memberId: dto.memberId, status: 'ACTIVE', shg: scopeWhere },
          select: { id: true },
        });
        if (!membership) {
          throw new ForbiddenException('Target SHG member is outside your authorized scope');
        }
      } else {
        const shg = await this.prisma.shg.findFirst({
          where: { AND: [scopeWhere, { id: dto.shgId }] },
          select: { id: true },
        });
        if (!shg) {
          throw new ForbiddenException('Target SHG is outside your authorized scope');
        }
      }
    }

    try {
      const { data, replayed } = await this.idempotency.checkOrExecute(
        dto.idempotencyKey,
        'POST /api/v1/payments',
        dto,
        async (persistInTx) => {
          return this.prisma.$transaction(async (tx) => {
            const dupRef = await tx.payment.findUnique({
              where: { paymentReference: dto.paymentReference },
            });
            if (dupRef) {
              throw new ConflictException(`Payment reference "${dto.paymentReference}" already recorded`);
            }

            const paymentNumber = `PAY-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;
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

            const receiptNumber = `RCPT-PAY-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;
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

            const result = { payment, receipt };
            if (persistInTx) {
              await persistInTx(tx, result);
            }
            return result;
          });
        },
      );
      return { ...data, idempotentReplay: replayed };
    } catch (err: unknown) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException(`Payment reference "${dto.paymentReference}" already recorded`);
      }
      throw err;
    }
  }

  private resolveWebhookSecret(): string {
    const mode = this.config.get<string>('INTEGRATION_MODE') || 'mock';
    if (mode === 'authorized_live') {
      return this.config.getOrThrow<string>('PAYMENT_WEBHOOK_SECRET');
    }
    if (mode === 'sandbox') {
      const dedicated = this.config.get<string>('PAYMENT_WEBHOOK_SECRET');
      if (dedicated) return dedicated;
    }
    return this.config.getOrThrow<string>('WEBHOOK_SIMULATION_SECRET');
  }

  verifyWebhookSignature(
    rawBody: Buffer,
    signatureHeader: string | undefined,
    timestampHeader: string | undefined,
  ): Date {
    if (!timestampHeader || !timestampHeader.trim()) {
      throw new UnauthorizedException('Missing webhook timestamp header (X-Webhook-Timestamp)');
    }
    const rawTs = timestampHeader.trim();
    const tsMs = /^\d{10}$/.test(rawTs)
      ? Number(rawTs) * 1000
      : /^\d{13}$/.test(rawTs)
        ? Number(rawTs)
        : Date.parse(rawTs);

    if (!Number.isFinite(tsMs)) {
      throw new UnauthorizedException('Malformed webhook timestamp header');
    }

    const now = Date.now();
    if (now - tsMs > MAX_WEBHOOK_AGE_MS) {
      throw new UnauthorizedException('Expired webhook timestamp (outside anti-replay window)');
    }
    if (tsMs - now > MAX_FUTURE_SKEW_MS) {
      throw new UnauthorizedException('Webhook timestamp exceeds allowed future clock skew');
    }

    if (!signatureHeader || !signatureHeader.trim()) {
      throw new UnauthorizedException('Missing webhook signature header (X-Webhook-Signature)');
    }

    const sigMatch = /^(?:sha256=)?([0-9a-fA-F]{64})$/.exec(signatureHeader.trim());
    if (!sigMatch) {
      throw new UnauthorizedException('Invalid webhook signature format or length');
    }

    const providedBuf = Buffer.from(sigMatch[1].toLowerCase(), 'hex');
    const secret = this.resolveWebhookSecret();
    const signedPayload = Buffer.concat([Buffer.from(`${rawTs}.`, 'utf8'), rawBody]);
    const expectedBuf = crypto.createHmac('sha256', secret).update(signedPayload).digest();

    if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
      throw new UnauthorizedException('Invalid webhook HMAC signature');
    }

    return new Date(tsMs);
  }

  async simulateAuthorizedSandboxWebhook(
    user: AuthenticatedContext,
    payload: WebhookEventInput,
    requestId?: string,
  ) {
    const mode = this.config.get<string>('INTEGRATION_MODE') || 'mock';
    if (mode !== 'mock' && mode !== 'sandbox') {
      throw new ForbiddenException('Webhook simulation is disabled in live integration mode');
    }

    const targetPayment = await this.prisma.payment.findUnique({
      where: { paymentReference: payload.paymentRef },
      select: { id: true, shgId: true },
    });
    if (targetPayment?.shgId) {
      const scopedShg = await this.prisma.shg.findFirst({
        where: { AND: [this.geoScope.buildShgWhere(user), { id: targetPayment.shgId }] },
        select: { id: true },
      });
      if (!scopedShg) {
        throw new ForbiddenException('Target payment is outside your authorized geographic scope');
      }
    }

    const timestamp = String(Math.floor(Date.now() / 1000));
    const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
    const secret = this.resolveWebhookSecret();
    const signedPayload = Buffer.concat([Buffer.from(`${timestamp}.`, 'utf8'), rawBody]);
    const signature = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');

    return this.handleSignedWebhook(payload, rawBody, signature, timestamp, requestId);
  }

  async handleSignedWebhook(
    payload: WebhookEventInput,
    rawBody: Buffer,
    signatureHeader: string | undefined,
    timestampHeader: string | undefined,
    requestId?: string,
  ) {
    this.verifyWebhookSignature(rawBody, signatureHeader, timestampHeader);

    const dupEvent = await this.prisma.paymentProviderEvent.findUnique({
      where: { providerEventId: payload.providerEventId },
    });
    if (dupEvent) {
      throw new ConflictException(`Duplicate webhook event "${payload.providerEventId}" rejected`);
    }

    const receivedPaise = decimalStringToPaise(payload.amount);

    let txOutcome:
      | { conflictReason: string }
      | { matched: false; event: unknown; exception: unknown }
      | { matched: true; amountMismatch: true; event: unknown; exception: unknown }
      | { matched: true; payment: unknown; event: unknown };

    try {
      txOutcome = await this.prisma.$transaction(async (tx) => {
        const payment = await tx.payment.findUnique({
          where: { paymentReference: payload.paymentRef },
        });

        if (!payment) {
          const event = await tx.paymentProviderEvent.create({
            data: {
              paymentId: null,
              providerName: payload.providerName,
              providerEventId: payload.providerEventId,
              eventType: payload.eventType,
              paymentRef: payload.paymentRef,
              amount: payload.amount,
              payload: payload as never,
              processed: false,
            },
          });
          const exception = await tx.reconciliationException.create({
            data: {
              exceptionType: 'UNMATCHED_PAYMENT',
              paymentRef: payload.paymentRef,
              expectedAmount: '0.00',
              receivedAmount: payload.amount,
              status: 'OPEN',
              resolutionNotes: `Signed webhook ${payload.providerEventId} received for unknown reference ${payload.paymentRef}`,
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
          return { matched: false as const, event, exception };
        }

        const isMutable = (MUTABLE_PAYMENT_STATUSES as readonly string[]).includes(payment.paymentStatus);
        if (!isMutable) {
          await tx.paymentProviderEvent.create({
            data: {
              paymentId: payment.id,
              providerName: payload.providerName,
              providerEventId: payload.providerEventId,
              eventType: payload.eventType,
              paymentRef: payload.paymentRef,
              amount: payload.amount,
              payload: payload as never,
              processed: false,
            },
          });
          await this.audit.log(
            {
              actorUsername: `webhook:${payload.providerName}`,
              action: 'WEBHOOK_CONFLICT_REJECTED',
              entityType: 'PAYMENT',
              entityId: payment.id,
              previousValues: {
                paymentStatus: payment.paymentStatus,
                verificationStatus: payment.verificationStatus,
              },
              newValues: {
                rejectedEventType: payload.eventType,
                providerEventId: payload.providerEventId,
              },
              reason: `Cannot transition payment from ${payment.paymentStatus}`,
              requestId,
            },
            tx,
          );
          return {
            conflictReason: `Invalid payment state transition: ${payment.paymentNumber} is already ${payment.paymentStatus}`,
          };
        }

        const expectedPaise = decimalStringToPaise(payment.amount.toString());
        if (expectedPaise !== receivedPaise) {
          const mismatchLock = await tx.payment.updateMany({
            where: {
              id: payment.id,
              paymentStatus: { in: [...MUTABLE_PAYMENT_STATUSES] },
            },
            data: { paymentStatus: 'AMOUNT_MISMATCH', verificationStatus: 'DISPUTED' },
          });
          if (mismatchLock.count === 0) {
            return {
              conflictReason: `Payment ${payment.paymentNumber} state changed concurrently before mismatch recording`,
            };
          }

          const event = await tx.paymentProviderEvent.create({
            data: {
              paymentId: payment.id,
              providerName: payload.providerName,
              providerEventId: payload.providerEventId,
              eventType: payload.eventType,
              paymentRef: payload.paymentRef,
              amount: payload.amount,
              payload: payload as never,
              processed: true,
            },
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
          await this.audit.log(
            {
              actorUsername: `webhook:${payload.providerName}`,
              action: 'WEBHOOK_AMOUNT_MISMATCH',
              entityType: 'PAYMENT',
              entityId: payment.id,
              newValues: {
                expectedAmount: payment.amount.toString(),
                receivedAmount: payload.amount,
                providerEventId: payload.providerEventId,
              },
              requestId,
            },
            tx,
          );
          return { matched: true as const, amountMismatch: true as const, event, exception };
        }

        const nextPaymentStatus = payload.eventType === 'PAYMENT_CAPTURED' ? 'CONFIRMED' : 'FAILED';
        const nextVerificationStatus = payload.eventType === 'PAYMENT_CAPTURED' ? 'VERIFIED' : 'REJECTED';

        const transitionLock = await tx.payment.updateMany({
          where: {
            id: payment.id,
            paymentStatus: { in: [...MUTABLE_PAYMENT_STATUSES] },
          },
          data: {
            providerReference: payload.providerReference || payload.providerEventId,
            paymentStatus: nextPaymentStatus,
            verificationStatus: nextVerificationStatus,
            confirmedAt: nextPaymentStatus === 'CONFIRMED' ? new Date() : null,
          },
        });
        if (transitionLock.count === 0) {
          return {
            conflictReason: `Payment ${payment.paymentNumber} is already finalized and cannot be updated`,
          };
        }

        const event = await tx.paymentProviderEvent.create({
          data: {
            paymentId: payment.id,
            providerName: payload.providerName,
            providerEventId: payload.providerEventId,
            eventType: payload.eventType,
            paymentRef: payload.paymentRef,
            amount: payload.amount,
            payload: payload as never,
            processed: true,
          },
        });
        const updatedPayment = await tx.payment.findUniqueOrThrow({ where: { id: payment.id } });

        await this.audit.log(
          {
            actorUsername: `webhook:${payload.providerName}`,
            action:
              nextPaymentStatus === 'CONFIRMED'
                ? 'WEBHOOK_PAYMENT_CONFIRMED'
                : 'WEBHOOK_PAYMENT_FAILED',
            entityType: 'PAYMENT',
            entityId: payment.id,
            previousValues: { paymentStatus: payment.paymentStatus },
            newValues: {
              paymentStatus: updatedPayment.paymentStatus,
              providerEventId: payload.providerEventId,
            },
            requestId,
          },
          tx,
        );

        return { matched: true as const, payment: updatedPayment, event };
      });
    } catch (err: unknown) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException(`Duplicate webhook event "${payload.providerEventId}" rejected`);
      }
      throw err;
    }

    if ('conflictReason' in txOutcome) {
      throw new ConflictException(txOutcome.conflictReason);
    }
    return txOutcome;
  }
}
