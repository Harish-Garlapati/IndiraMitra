import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as crypto from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('SakhiSetu Phase 4A — Adversarial Security & Concurrency E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let superToken: string;
  let warangalToken: string;
  let financeToken: string;
  let loanAdminToken: string;
  let foToken: string;
  let memberToken: string;
  let kavithaToken: string;
  let kavithaPublicId: string;
  let nalgondaShgId: number;
  let nalgondaMemberId: number;
  let webhookSecret: string;

  const uniq = crypto.randomUUID().slice(0, 8).toUpperCase();

  const loginAs = async (username: string) => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username, password: 'SakhiDemo@2026!' })
      .expect(201);
    return res.body as {
      accessToken: string;
      refreshToken: string;
      user: { publicId: string; memberPublicId?: string | null };
    };
  };

  const signRawWebhook = (rawBody: string, tsOverride?: string, secretOverride?: string) => {
    const ts = tsOverride ?? String(Math.floor(Date.now() / 1000));
    const secret = secretOverride ?? webhookSecret;
    const sig = crypto.createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');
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
    warangalToken = (await loginAs('dist_warangal')).accessToken;
    financeToken = (await loginAs('finance_admin')).accessToken;
    loanAdminToken = (await loginAs('loan_admin')).accessToken;
    foToken = (await loginAs('field_officer1')).accessToken;
    memberToken = (await loginAs('member_lakshmi')).accessToken;
    const kavithaAuth = await loginAs('member_kavitha');
    kavithaToken = kavithaAuth.accessToken;
    kavithaPublicId = kavithaAuth.user.memberPublicId!;

    const allShgs = await request(app.getHttpServer())
      .get('/api/v1/shgs?limit=50')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200);
    const nlgShg = allShgs.body.items.find(
      (s: { id: number; district?: { code?: string } }) => s.district?.code === 'NLG_DEMO',
    );
    nalgondaShgId = nlgShg.id;

    const nlgMembers = await request(app.getHttpServer())
      .get(`/api/v1/members?shgId=${nalgondaShgId}&limit=5`)
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200);
    nalgondaMemberId = nlgMembers.body.items[0].id;
  }, 60000);

  afterAll(async () => {
    await app.close();
  });

  it('Priority 1: Enforces raw-body HMAC, anti-replay, immutability & authorized sandbox simulation', async () => {
    const payRef = `UPI-P4A-${uniq}`;
    await request(app.getHttpServer())
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId: 1,
        memberId: 1,
        purposeType: 'SAVINGS',
        amount: '350.00',
        paymentMethod: 'UPI',
        paymentReference: payRef,
        providerName: 'SANDBOX_UPI',
        idempotencyKey: `IDEM-P4A-PAY-${uniq}`,
      })
      .expect(201);

    const validPayload = {
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-P4A-${uniq}`,
      eventType: 'PAYMENT_CAPTURED',
      paymentRef: payRef,
      amount: '350.00',
    };
    const rawValid = JSON.stringify(validPayload);

    // 1. Missing signature & missing timestamp -> 401
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .send(rawValid)
      .expect(401);

    // 2. Malformed/bad signature -> 401
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', String(Math.floor(Date.now() / 1000)))
      .set('X-Webhook-Signature', 'deadbeef')
      .send(rawValid)
      .expect(401);

    // 3. Expired timestamp (>5m old) -> 401
    const expiredTs = String(Math.floor(Date.now() / 1000) - 600);
    const expiredSign = signRawWebhook(rawValid, expiredTs);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', expiredSign.ts)
      .set('X-Webhook-Signature', expiredSign.sig)
      .send(rawValid)
      .expect(401);

    // 4. Tampered raw JSON bytes vs signature over original formatting -> 401
    const spacedRaw = JSON.stringify(validPayload, null, 2);
    const compactSig = signRawWebhook(rawValid);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', compactSig.ts)
      .set('X-Webhook-Signature', compactSig.sig)
      .send(spacedRaw)
      .expect(401);

    // 5. Concurrent identical webhook delivery -> only 1 succeeds (201), peer gets 409
    const raceSig = signRawWebhook(rawValid);
    const [rA, rB] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Webhook-Timestamp', raceSig.ts)
        .set('X-Webhook-Signature', raceSig.sig)
        .send(rawValid),
      request(app.getHttpServer())
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Webhook-Timestamp', raceSig.ts)
        .set('X-Webhook-Signature', raceSig.sig)
        .send(rawValid),
    ]);
    const statuses = [rA.status, rB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    // 6. Attempted downgrade of CONFIRMED payment to PAYMENT_FAILED -> 409
    const downgradeRaw = JSON.stringify({
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-P4A-DWN-${uniq}`,
      eventType: 'PAYMENT_FAILED',
      paymentRef: payRef,
      amount: '350.00',
    });
    const dwnSig = signRawWebhook(downgradeRaw);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', dwnSig.ts)
      .set('X-Webhook-Signature', dwnSig.sig)
      .send(downgradeRaw)
      .expect(409);

    // 7. Unauthorized role (SHG_MEMBER) cannot call admin sandbox simulator -> 403
    await request(app.getHttpServer())
      .post('/api/v1/payments/sandbox/simulate-webhook')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        providerName: 'SANDBOX_UPI',
        providerEventId: `EVT-P4A-MEM-${uniq}`,
        eventType: 'PAYMENT_CAPTURED',
        paymentRef: `ANY-${uniq}`,
        amount: '100.00',
      })
      .expect(403);
  });

  it('Priority 2: Enforces strict member ownership, RBAC & geographic boundaries across domains', async () => {
    // Member office-bearer (SHG_PRESIDENT) can inspect own details & privacy-masked SHG peer identity,
    // but is denied private dashboards and passbooks of peers
    await request(app.getHttpServer())
      .get('/api/v1/reports/member-dashboard')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/members/1')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(200);
    const maskedPeerRes = await request(app.getHttpServer())
      .get('/api/v1/members/2')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(200);
    expect(maskedPeerRes.body.privacyRestricted).toBe(true);
    expect(maskedPeerRes.body.bankAccounts).toBeUndefined();
    expect(maskedPeerRes.body.loanAccounts).toBeUndefined();

    await request(app.getHttpServer())
      .get('/api/v1/reports/member-dashboard?memberId=2')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/savings/member/2')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    // Ordinary SHG_MEMBER (member_kavitha) is allowed on own records and strictly blocked from ALL peers
    await request(app.getHttpServer())
      .get('/api/v1/reports/member-dashboard')
      .set('Authorization', `Bearer ${kavithaToken}`)
      .expect(200);
    const kavithaSelfRes = await request(app.getHttpServer())
      .get(`/api/v1/members/${kavithaPublicId}`)
      .set('Authorization', `Bearer ${kavithaToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/api/v1/savings/member/${kavithaSelfRes.body.id}`)
      .set('Authorization', `Bearer ${kavithaToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/members/11')
      .set('Authorization', `Bearer ${kavithaToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/v1/savings/member/11')
      .set('Authorization', `Bearer ${kavithaToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/reports/member-dashboard?memberId=11')
      .set('Authorization', `Bearer ${kavithaToken}`)
      .expect(403);

    // Training assessment self-grading privilege escalation denied for SHG_MEMBER -> 403
    await request(app.getHttpServer())
      .post('/api/v1/training/assessments')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ enrollmentId: 1, assessmentScore: '100', passed: true })
      .expect(403);

    // Warangal District Admin denied access to Nalgonda resources
    await request(app.getHttpServer())
      .get(`/api/v1/savings/ledger/${nalgondaShgId}`)
      .set('Authorization', `Bearer ${warangalToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .get(`/api/v1/members/${nalgondaMemberId}`)
      .set('Authorization', `Bearer ${warangalToken}`)
      .expect(404);

    // Non-SUPER_ADMIN denied creating a SUPER_ADMIN account -> 403
    await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${warangalToken}`)
      .send({
        username: `rogue_sa_${uniq.toLowerCase()}`,
        fullName: 'Rogue Super Admin',
        password: 'StrongPassword@123',
        roleCode: 'SUPER_ADMIN',
      })
      .expect(403);
  });

  it('Priority 3: Enforces atomic idempotency & concurrency locks on real MariaDB savings and loans', async () => {
    // Create an isolated test SHG + member so existing seeded balances remain intact
    const shgRes = await request(app.getHttpServer())
      .post('/api/v1/shgs')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        name: `P4A Conc SHG ${uniq}`,
        groupCode: `SHG-P4A-${uniq}`,
        classification: 'RURAL',
        formationDate: '2026-12-01',
        monthlySavingsTarget: '250.00',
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
        fullName: `P4A Conc Member ${uniq}`,
        guardianName: 'Guardian Name',
        phone: `9876${String(Math.floor(100000 + Math.random() * 899999))}`,
        dateOfBirth: '1991-05-15',
        designation: 'MEMBER',
        consentAccepted: true,
      })
      .expect(201);
    const memId = memRes.body.id as number;

    // 1. Concurrent savings collections with IDENTICAL idempotencyKey -> balance posted ONLY ONCE!
    const sharedIdemKey = `IDEM-P4A-CONC-${uniq}`;
    const sharedTxRef = `TXREF-P4A-${uniq}`;
    const [sav1, sav2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/savings/collections')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          shgId,
          memberId: memId,
          amount: '250.00',
          paymentMethod: 'CASH',
          transactionReference: sharedTxRef,
          collectionDate: '2026-12-03',
          idempotencyKey: sharedIdemKey,
        }),
      request(app.getHttpServer())
        .post('/api/v1/savings/collections')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          shgId,
          memberId: memId,
          amount: '250.00',
          paymentMethod: 'CASH',
          transactionReference: sharedTxRef,
          collectionDate: '2026-12-03',
          idempotencyKey: sharedIdemKey,
        }),
    ]);
    expect(sav1.status).toBe(201);
    expect(sav2.status).toBe(201);
    expect(sav1.body.transaction.transactionNumber).toBe(sav2.body.transaction.transactionNumber);
    expect([sav1.body.idempotentReplay, sav2.body.idempotentReplay].sort()).toEqual([false, true]);

    const txCount = await prisma.savingsTransaction.count({ where: { memberId: memId } });
    expect(txCount).toBe(1);

    // 2. Concurrent loan disbursement -> EXACTLY ONE 201 and ONE 409 Conflict!
    const loanAppRes = await request(app.getHttpServer())
      .post('/api/v1/loans')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        shgId,
        memberId: memId,
        lenderCategory: 'INTERNAL_SHG',
        lenderName: `P4A Corpus ${uniq}`,
        purpose: 'Concurrency race verification',
        requestedPrincipal: '2000.00',
        annualInterestRate: '12.00',
        tenureMonths: 3,
        groupResolutionRef: `RES-P4A-${uniq}`,
        resolutionDate: '2026-12-01',
      })
      .expect(201);

    const approvedRes = await request(app.getHttpServer())
      .post(`/api/v1/loans/applications/${loanAppRes.body.id}/approve`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({ decision: 'APPROVED', sanctionedAmount: '2000.00', remarks: 'Phase 4A concurrency test' })
      .expect(201);
    const loanAccountId = approvedRes.body.loanAccount.id as number;

    const [d1, d2] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/v1/loans/${loanAccountId}/disburse`)
        .set('Authorization', `Bearer ${loanAdminToken}`)
        .send({ mode: 'INTERNAL_CASH', disbursementDate: '2026-12-02' }),
      request(app.getHttpServer())
        .post(`/api/v1/loans/${loanAccountId}/disburse`)
        .set('Authorization', `Bearer ${loanAdminToken}`)
        .send({ mode: 'INTERNAL_CASH', disbursementDate: '2026-12-02' }),
    ]);
    expect([d1.status, d2.status].sort((a, b) => a - b)).toEqual([201, 409]);

    const disbCount = await prisma.loanDisbursement.count({ where: { loanAccountId } });
    expect(disbCount).toBe(1);
  });

  it('Priority 4: Rejects concurrent refresh token race and preserves sibling sessions across logout', async () => {
    const sessA = await loginAs('member_lakshmi');
    const sessB = await loginAs('member_lakshmi');

    // Concurrent refresh on sessA's token -> 1 succeeds (201), 1 detects reuse & revokes family (403)
    const [ref1, ref2] = await Promise.all([
      request(app.getHttpServer()).post('/api/v1/auth/refresh').send({ refreshToken: sessA.refreshToken }),
      request(app.getHttpServer()).post('/api/v1/auth/refresh').send({ refreshToken: sessA.refreshToken }),
    ]);
    expect([ref1.status, ref2.status].sort((a, b) => a - b)).toEqual([201, 403]);

    // Sibling session sessB for the SAME user remains completely valid
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${sessB.accessToken}`)
      .expect(200);

    // Explicit logout of sessB invalidates its JWT immediately (401) while leaving unrelated memberToken valid
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${sessB.accessToken}`)
      .send({ refreshToken: sessB.refreshToken })
      .expect(201);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${sessB.accessToken}`)
      .expect(401);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(200);
  });
});
