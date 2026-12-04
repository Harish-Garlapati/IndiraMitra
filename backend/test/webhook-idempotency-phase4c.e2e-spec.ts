import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as crypto from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('SakhiSetu Phase 4C — Webhook, Idempotency & Crash-Recovery E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let superToken: string;
  let financeToken: string;
  let loanAdminToken: string;
  let foToken: string;
  let webhookSecret: string;

  const uniq = crypto.randomUUID().slice(0, 8).toUpperCase();

  const loginAs = async (username: string) => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username, password: 'SakhiDemo@2026!' })
      .expect(201);
    return res.body as { accessToken: string };
  };

  const signWebhook = (rawBody: string, tsOverride?: string, secretOverride?: string) => {
    const ts = tsOverride ?? String(Math.floor(Date.now() / 1000));
    const sig = crypto
      .createHmac('sha256', secretOverride ?? webhookSecret)
      .update(`${ts}.${rawBody}`)
      .digest('hex');
    return { ts, sig };
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api/v1');
    await app.init();

    prisma = app.get(PrismaService);
    webhookSecret = app.get(ConfigService).getOrThrow<string>('WEBHOOK_SIMULATION_SECRET');

    superToken = (await loginAs('superadmin')).accessToken;
    financeToken = (await loginAs('finance_admin')).accessToken;
    loanAdminToken = (await loginAs('loan_admin')).accessToken;
    foToken = (await loginAs('field_officer1')).accessToken;
  }, 60000);

  afterAll(async () => {
    await app.close();
  });

  it('validates sequential replay, concurrent duplicate delivery (same & distinct eventIds), tampered body & bad signatures with single effect', async () => {
    const payRef = `UPI-4C-DUP-${uniq}`;
    await request(app.getHttpServer())
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId: 1,
        memberId: 1,
        purposeType: 'SAVINGS',
        amount: '450.00',
        paymentMethod: 'UPI',
        paymentReference: payRef,
        providerName: 'SANDBOX_UPI',
        idempotencyKey: `IDEM-4C-PAY-${uniq}`,
      })
      .expect(201);

    const basePayload = {
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-4C-REP-${uniq}`,
      eventType: 'PAYMENT_CAPTURED',
      paymentRef: payRef,
      amount: '450.00',
    };
    const rawBody = JSON.stringify(basePayload);

    // 1. Invalid signature (wrong HMAC secret) -> 401, no provider event persisted
    const badSecretSig = signWebhook(rawBody, undefined, 'wrong-secret-0123456789abcdef012345');
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', badSecretSig.ts)
      .set('X-Webhook-Signature', badSecretSig.sig)
      .send(rawBody)
      .expect(401);

    // 2. Valid signature calculated over original rawBody, then body field modified -> 401
    const origSig = signWebhook(rawBody);
    const modifiedBody = JSON.stringify({ ...basePayload, amount: '4500.00' });
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', origSig.ts)
      .set('X-Webhook-Signature', origSig.sig)
      .send(modifiedBody)
      .expect(401);

    // 3. First valid webhook -> 201 CONFIRMED
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', origSig.ts)
      .set('X-Webhook-Signature', origSig.sig)
      .send(rawBody)
      .expect(201);

    // 4. Sequential identical event replay -> 409 Conflict
    const replaySig = signWebhook(rawBody);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', replaySig.ts)
      .set('X-Webhook-Signature', replaySig.sig)
      .send(rawBody)
      .expect(409);

    const eventsForPay = await prisma.paymentProviderEvent.count({ where: { paymentRef: payRef } });
    expect(eventsForPay).toBe(1);

    // 5. Concurrent duplicate delivery with DISTINCT providerEventIds for the SAME paymentRef -> [201, 409]
    const raceRef = `UPI-4C-R2-${uniq}`;
    await request(app.getHttpServer())
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId: 1,
        memberId: 1,
        purposeType: 'SAVINGS',
        amount: '325.00',
        paymentMethod: 'UPI',
        paymentReference: raceRef,
        providerName: 'SANDBOX_UPI',
        idempotencyKey: `IDEM-4C-R2-${uniq}`,
      })
      .expect(201);

    const rawA = JSON.stringify({
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-4C-RA-${uniq}`,
      eventType: 'PAYMENT_CAPTURED',
      paymentRef: raceRef,
      amount: '325.00',
    });
    const rawB = JSON.stringify({
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-4C-RB-${uniq}`,
      eventType: 'PAYMENT_CAPTURED',
      paymentRef: raceRef,
      amount: '325.00',
    });
    const sigA = signWebhook(rawA);
    const sigB = signWebhook(rawB);

    const [resA, resB] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Webhook-Timestamp', sigA.ts)
        .set('X-Webhook-Signature', sigA.sig)
        .send(rawA),
      request(app.getHttpServer())
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Webhook-Timestamp', sigB.ts)
        .set('X-Webhook-Signature', sigB.sig)
        .send(rawB),
    ]);
    expect([resA.status, resB.status].sort((a, b) => a - b)).toEqual([201, 409]);

    const racePayment = await prisma.payment.findUniqueOrThrow({ where: { paymentReference: raceRef } });
    expect(racePayment.paymentStatus).toBe('CONFIRMED');
  });

  it('handles out-of-order orphan webhook, expired 102 lock recovery, and simulated post-commit crash recovery without double effect', async () => {
    // 1. Out-of-order webhook before payment record exists -> creates OPEN UNMATCHED_PAYMENT exception
    const orphanRef = `UPI-4C-ORPHAN-${uniq}`;
    const orphanRaw = JSON.stringify({
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-4C-ORPHAN-${uniq}`,
      eventType: 'PAYMENT_CAPTURED',
      paymentRef: orphanRef,
      amount: '210.00',
    });
    const orphanSig = signWebhook(orphanRaw);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', orphanSig.ts)
      .set('X-Webhook-Signature', orphanSig.sig)
      .send(orphanRaw)
      .expect(201);

    const orphanExc = await prisma.reconciliationException.findFirst({
      where: { paymentRef: orphanRef, status: 'OPEN', exceptionType: 'UNMATCHED_PAYMENT' },
    });
    expect(orphanExc).not.toBeNull();

    // Create isolated SHG + member for financial crash-recovery tests
    const shgRes = await request(app.getHttpServer())
      .post('/api/v1/shgs')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        name: `P4C CrashTest SHG ${uniq}`,
        groupCode: `SHG-4C-${uniq}`,
        classification: 'RURAL',
        formationDate: '2026-12-01',
        monthlySavingsTarget: '300.00',
        stateId: 1,
        districtId: 1,
        mandalId: 1,
        villageId: 1,
      })
      .expect(201);
    const shgId = shgRes.body.id as number;

    const memRes = await request(app.getHttpServer())
      .post('/api/v1/members')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        shgId,
        fullName: `P4C Member ${uniq}`,
        guardianName: 'Guardian',
        phone: `9666${String(Math.floor(100000 + Math.random() * 899999))}`,
        dateOfBirth: '1991-06-15',
        designation: 'MEMBER',
        consentAccepted: true,
      })
      .expect(201);
    const memId = memRes.body.id as number;

    // 2. Abandoned 102 lock recovery (>60s old) recovers cleanly and creates 1 transaction
    const abandonedKey = `IDEM-4C-ABANDONED-${uniq}`;
    const abandonedBody = {
      shgId,
      memberId: memId,
      amount: '300.00',
      paymentMethod: 'CASH',
      transactionReference: `SAV-4C-ABD-${uniq}`,
      collectionDate: '2026-12-04',
      idempotencyKey: abandonedKey,
    };
    const reqHash = crypto.createHash('sha256').update(JSON.stringify(abandonedBody)).digest('hex');
    await prisma.idempotencyRecord.create({
      data: {
        idempotencyKey: abandonedKey,
        endpoint: 'POST /api/v1/savings/collections',
        requestHash: reqHash,
        responseCode: 102,
        responseBody: { processing: true },
        createdAt: new Date(Date.now() - 120_000),
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });

    const savRes = await request(app.getHttpServer())
      .post('/api/v1/savings/collections')
      .set('Authorization', `Bearer ${financeToken}`)
      .send(abandonedBody)
      .expect(201);
    expect(savRes.body.idempotentReplay).toBe(false);

    // 3. Simulated process crash after CORRECTION_CREDIT commit before 201 response persistence
    const corrKey = `IDEM-4C-CORR-${uniq}`;
    const corrBody = {
      originalTransactionId: savRes.body.transaction.id,
      adjustmentType: 'CORRECTION_CREDIT',
      amount: '50.00',
      reason: 'Phase 4C crash-before-response-persistence verification',
      idempotencyKey: corrKey,
    };
    await request(app.getHttpServer())
      .post('/api/v1/savings/adjustments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send(corrBody)
      .expect(201);

    // Verify atomic in-tx persistence immediately stored responseCode 201
    const committedIdem = await prisma.idempotencyRecord.findUniqueOrThrow({
      where: { idempotencyKey: corrKey },
    });
    expect(committedIdem.responseCode).toBe(201);

    // Simulate a crash where response persistence stayed at stale 102 (>60s old) despite ledger commit
    await prisma.idempotencyRecord.update({
      where: { idempotencyKey: corrKey },
      data: { responseCode: 102, createdAt: new Date(Date.now() - 120_000) },
    });

    await request(app.getHttpServer())
      .post('/api/v1/savings/adjustments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send(corrBody)
      .expect(409);

    // Verify member balance is STILL 350.00 (not 400.00) -> single financial effect!
    const memAcc = await prisma.savingsAccount.findFirstOrThrow({
      where: { shgId, memberId: memId, accountScope: 'MEMBER' },
    });
    expect(Number(memAcc.currentBalance.toString())).toBe(350);

    // 4. Simulated post-commit crash on LOAN REPAYMENT (201 persisted in tx -> forced 102 -> retry blocked 409)
    const appRes = await request(app.getHttpServer())
      .post('/api/v1/loans')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        shgId,
        memberId: memId,
        lenderCategory: 'INTERNAL_SHG',
        lenderName: `P4C SHG ${uniq}`,
        purpose: 'Crash recovery test loan',
        requestedPrincipal: '1200.00',
        annualInterestRate: '12.00',
        tenureMonths: 3,
        groupResolutionRef: `RES-4C-${uniq}`,
        resolutionDate: '2026-12-01',
      })
      .expect(201);

    const apprRes = await request(app.getHttpServer())
      .post(`/api/v1/loans/applications/${appRes.body.id}/approve`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({ decision: 'APPROVED', sanctionedAmount: '1200.00', remarks: 'P4C test sanction' })
      .expect(201);
    const loanId = apprRes.body.loanAccount.id as number;

    await request(app.getHttpServer())
      .post(`/api/v1/loans/${loanId}/disburse`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({ mode: 'INTERNAL_CASH', disbursementDate: '2026-12-02' })
      .expect(201);

    const repKey = `IDEM-4C-REP-${uniq}`;
    const repBody = {
      loanAccountId: loanId,
      amount: '412.00',
      paymentMethod: 'CASH',
      paymentReference: `REP-4C-${uniq}`,
      repaymentDate: '2026-12-04',
      feePortion: '0.00',
      idempotencyKey: repKey,
    };
    await request(app.getHttpServer())
      .post(`/api/v1/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send(repBody)
      .expect(201);

    const repIdem = await prisma.idempotencyRecord.findUniqueOrThrow({ where: { idempotencyKey: repKey } });
    expect(repIdem.responseCode).toBe(201);

    await prisma.idempotencyRecord.update({
      where: { idempotencyKey: repKey },
      data: { responseCode: 102, createdAt: new Date(Date.now() - 120_000) },
    });

    await request(app.getHttpServer())
      .post(`/api/v1/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send(repBody)
      .expect(409);

    const repCount = await prisma.loanRepayment.count({ where: { loanAccountId: loanId } });
    expect(repCount).toBe(1);
  });
});
