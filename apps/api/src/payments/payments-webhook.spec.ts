import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'node:crypto';
import { PaymentsService, WebhookEventInput } from './payments.service';
import { PrismaService } from '../database/prisma.service';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';
import { IdempotencyService } from '../common/services/idempotency.service';
import { GeographyScopeService } from '../common/services/geography-scope.service';

describe('PaymentsService Webhook Security (Adversarial Unit Suite)', () => {
  const secret = 'test-webhook-secret-key-at-least-32-chars';
  const payload: WebhookEventInput = {
    providerName: 'SANDBOX_UPI',
    providerEventId: 'EVT-UNIT-001',
    eventType: 'PAYMENT_CAPTURED',
    paymentRef: 'UPI-UNIT-REF-001',
    amount: '500.00',
  };
  const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');

  const sign = (ts: string, bodyBuf: Buffer) =>
    crypto
      .createHmac('sha256', secret)
      .update(Buffer.concat([Buffer.from(`${ts}.`, 'utf8'), bodyBuf]))
      .digest('hex');

  const createService = (prismaOverrides: Record<string, unknown> = {}) => {
    const mockTx = {
      payment: {
        findUnique: jest.fn(),
        updateMany: jest.fn(),
        findUniqueOrThrow: jest.fn(),
      },
      paymentProviderEvent: { create: jest.fn().mockResolvedValue({ id: 1 }) },
      reconciliationException: { create: jest.fn().mockResolvedValue({ id: 1 }) },
      ...prismaOverrides,
    };
    const prisma = {
      paymentProviderEvent: { findUnique: jest.fn().mockResolvedValue(null) },
      payment: { findUnique: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx)),
      ...prismaOverrides,
    } as unknown as PrismaService;

    const config = {
      getOrThrow: jest.fn((k: string) => {
        if (k === 'WEBHOOK_SIMULATION_SECRET') return secret;
        throw new Error(`Missing config ${k}`);
      }),
      get: jest.fn((k: string) => (k === 'INTEGRATION_MODE' ? 'mock' : undefined)),
    } as unknown as ConfigService;

    const audit = { log: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService;

    const service = new PaymentsService(
      prisma,
      {} as CryptoService,
      audit,
      {} as IdempotencyService,
      new GeographyScopeService(),
      config,
    );

    return { service, mockTx, prisma, audit };
  };

  it('rejects missing signature, missing timestamp, bad encoding, wrong length, expired, and future timestamps', () => {
    const { service } = createService();
    const nowTs = String(Math.floor(Date.now() / 1000));
    const validSig = sign(nowTs, rawBody);

    expect(() => service.verifyWebhookSignature(rawBody, undefined, nowTs)).toThrow(
      UnauthorizedException,
    );
    expect(() => service.verifyWebhookSignature(rawBody, validSig, undefined)).toThrow(
      UnauthorizedException,
    );
    expect(() => service.verifyWebhookSignature(rawBody, 'not-hex', nowTs)).toThrow(
      UnauthorizedException,
    );
    expect(() => service.verifyWebhookSignature(rawBody, validSig.slice(0, 60), nowTs)).toThrow(
      UnauthorizedException,
    );

    const expiredTs = String(Math.floor(Date.now() / 1000) - 360);
    expect(() =>
      service.verifyWebhookSignature(rawBody, sign(expiredTs, rawBody), expiredTs),
    ).toThrow(UnauthorizedException);

    const futureTs = String(Math.floor(Date.now() / 1000) + 120);
    expect(() =>
      service.verifyWebhookSignature(rawBody, sign(futureTs, rawBody), futureTs),
    ).toThrow(UnauthorizedException);
  });

  it('rejects signatures when raw body differs even slightly (key order or whitespace tampering)', () => {
    const { service } = createService();
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = sign(ts, rawBody);

    const reorderedRawBody = Buffer.from(
      JSON.stringify({
        amount: '500.00',
        paymentRef: 'UPI-UNIT-REF-001',
        eventType: 'PAYMENT_CAPTURED',
        providerEventId: 'EVT-UNIT-001',
        providerName: 'SANDBOX_UPI',
      }),
      'utf8',
    );
    expect(() => service.verifyWebhookSignature(reorderedRawBody, sig, ts)).toThrow(
      UnauthorizedException,
    );

    const swappedTs = String(Number(ts) + 1);
    expect(() => service.verifyWebhookSignature(rawBody, sig, swappedTs)).toThrow(
      UnauthorizedException,
    );

    expect(service.verifyWebhookSignature(rawBody, `sha256=${sig}`, ts)).toBeInstanceOf(Date);
  });

  it('rejects replayed providerEventId with ConflictException', async () => {
    const { service } = createService({
      paymentProviderEvent: { findUnique: jest.fn().mockResolvedValue({ id: 99 }) },
    });
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = sign(ts, rawBody);

    await expect(service.handleSignedWebhook(payload, rawBody, sig, ts)).rejects.toThrow(
      ConflictException,
    );
  });

  it('prevents downgrading or overwriting an already CONFIRMED payment and preserves conflict audit log', async () => {
    const txPayment = {
      findUnique: jest.fn().mockResolvedValue({
        id: 55,
        paymentNumber: 'PAY-00055',
        amount: '500.00',
        paymentStatus: 'CONFIRMED',
        verificationStatus: 'VERIFIED',
      }),
      updateMany: jest.fn(),
    };
    const { service, audit, mockTx } = createService({ payment: txPayment });
    const downgradePayload: WebhookEventInput = {
      ...payload,
      providerEventId: 'EVT-CONFLICT-002',
      eventType: 'PAYMENT_FAILED',
    };
    const downgradeRaw = Buffer.from(JSON.stringify(downgradePayload), 'utf8');
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = sign(ts, downgradeRaw);

    await expect(
      service.handleSignedWebhook(downgradePayload, downgradeRaw, sig, ts, 'req-1'),
    ).rejects.toThrow(ConflictException);

    expect(txPayment.updateMany).not.toHaveBeenCalled();
    expect(mockTx.paymentProviderEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ providerEventId: 'EVT-CONFLICT-002', processed: false }),
      }),
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'WEBHOOK_CONFLICT_REJECTED', entityId: 55 }),
      expect.anything(),
    );
  });
});
