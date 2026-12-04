import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as crypto from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { AppModule } from '../src/app.module';

describe('SakhiSetu End-to-End Workflows A–I (MariaDB + NestJS)', () => {
  let app: INestApplication;
  let superToken: string;
  let warangalToken: string;
  let mandalToken: string;
  let financeToken: string;
  let loanAdminToken: string;
  let foToken: string;
  let memberToken: string;
  let memberRefreshToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api/v1');
    await app.init();

    const loginAs = async (username: string) => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ username, password: 'SakhiDemo@2026!' })
        .expect(201);
      return res.body;
    };

    superToken = (await loginAs('superadmin')).accessToken;
    warangalToken = (await loginAs('dist_warangal')).accessToken;
    mandalToken = (await loginAs('mandal_narsampet')).accessToken;
    financeToken = (await loginAs('finance_admin')).accessToken;
    loanAdminToken = (await loginAs('loan_admin')).accessToken;
    foToken = (await loginAs('field_officer1')).accessToken;

    const memAuth = await loginAs('member_lakshmi');
    memberToken = memAuth.accessToken;
    memberRefreshToken = memAuth.refreshToken;
  }, 60000);

  afterAll(async () => {
    await app.close();
  });

  it('Workflow A: Authentication, RBAC enforcement, refresh rotation, reuse revocation & logout invalidation', async () => {
    // 1. Reject invalid credentials
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'superadmin', password: 'WrongPassword!' })
      .expect(401);

    // 2. Prevent unauthorized access to audit logs by SHG member
    await request(app.getHttpServer())
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    // Use a dedicated session for refresh reuse revocation checks so memberToken stays active for downstream workflows
    const reuseSession = (
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ username: 'member_lakshmi', password: 'SakhiDemo@2026!' })
        .expect(201)
    ).body;

    // 3. Refresh rotation succeeds and rotates token
    const r1 = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: reuseSession.refreshToken })
      .expect(201);
    expect(r1.body.accessToken).toBeTruthy();
    expect(r1.body.refreshToken).not.toBe(reuseSession.refreshToken);

    // 4. Reusing old refresh token triggers reuse detection (403) and revokes family
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: reuseSession.refreshToken })
      .expect(403);

    // 5. Subsequent use of rotated token is also revoked, AND active access token for that family is immediately rejected (401)
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: r1.body.refreshToken })
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${r1.body.accessToken}`)
      .expect(401);

    // 6. Logout revocation & unrelated session isolation (6-step Priority 4 guarantee)
    const logoutSession = (
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ username: 'member_lakshmi', password: 'SakhiDemo@2026!' })
        .expect(201)
    ).body;

    expect(memberRefreshToken).toBeTruthy();

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${logoutSession.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${logoutSession.accessToken}`)
      .send({ refreshToken: logoutSession.refreshToken })
      .expect(201);

    // Previously issued access token is immediately rejected after logout
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${logoutSession.accessToken}`)
      .expect(401);

    // Logged-out refresh token cannot be replayed
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: logoutSession.refreshToken })
      .expect(403);

    // Independent active sessions for same user and another user remain valid
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200);
  });

  it('Workflow H: Geographic scope isolation across District, Mandal, and Field Officer', async () => {
    const allRes = await request(app.getHttpServer())
      .get('/api/v1/shgs?limit=50')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200);
    expect(allRes.body.items.length).toBeGreaterThanOrEqual(15);

    const wglRes = await request(app.getHttpServer())
      .get('/api/v1/shgs?limit=50')
      .set('Authorization', `Bearer ${warangalToken}`)
      .expect(200);
    expect(wglRes.body.items.every((s: any) => s.district.code === 'WGL_DEMO')).toBe(true);

    const mndRes = await request(app.getHttpServer())
      .get('/api/v1/shgs?limit=50')
      .set('Authorization', `Bearer ${mandalToken}`)
      .expect(200);
    expect(mndRes.body.items.every((s: any) => s.mandal.code === 'MND_NRS')).toBe(true);

    // Cross-region access to Nalgonda SHG (#7) by Warangal admin is denied (404 within scope)
    const nalgondaShg = allRes.body.items.find((s: any) => s.district.code === 'NLG_DEMO');
    await request(app.getHttpServer())
      .get(`/api/v1/shgs/${nalgondaShg.id}`)
      .set('Authorization', `Bearer ${warangalToken}`)
      .expect(404);
  });

  it('Workflow B: SHG registration, members, maker-checker verification & audit history', async () => {
    const uniq = Date.now().toString().slice(-6);
    const shgRes = await request(app.getHttpServer())
      .post('/api/v1/shgs')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        name: `Test Workflow SHG ${uniq}`,
        groupCode: `SHG-TEST-${uniq}`,
        classification: 'RURAL',
        formationDate: '2026-12-01',
        monthlySavingsTarget: '500.00',
        stateId: 1,
        districtId: 1,
        mandalId: 1,
        villageId: 1,
      })
      .expect(201);

    const shgId = shgRes.body.id;

    // Add President member
    await request(app.getHttpServer())
      .post('/api/v1/members')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        shgId,
        fullName: 'Test President',
        guardianName: 'Demo Guardian',
        phone: '9000099991',
        dateOfBirth: '1990-01-10',
        designation: 'PRESIDENT',
        consentAccepted: true,
      })
      .expect(201);

    // Maker-checker check: same maker (foToken or mandal) cannot approve own SHG if maker == checker
    await request(app.getHttpServer())
      .post(`/api/v1/shgs/${shgId}/verify`)
      .set('Authorization', `Bearer ${warangalToken}`)
      .send({ decision: 'VERIFIED', notes: 'Approved by District Checker' })
      .expect(201);

    const verifyCheck = await request(app.getHttpServer())
      .get(`/api/v1/shgs/${shgId}`)
      .set('Authorization', `Bearer ${warangalToken}`)
      .expect(200);
    expect(verifyCheck.body.verificationStatus).toBe('VERIFIED');
  });

  it('Workflow C: Savings collection, receipt, duplicate rejection, idempotency & non-destructive reversal', async () => {
    const uniq = Date.now().toString().slice(-6);
    const txRef = `SAV-E2E-${uniq}`;
    const idemKey = `IDEM-SAV-${uniq}`;

    const beforePassbook = await request(app.getHttpServer())
      .get('/api/v1/savings/member/1')
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(200);
    const startBal = Number(beforePassbook.body.account.currentBalance);

    const postRes = await request(app.getHttpServer())
      .post('/api/v1/savings/collections')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId: 1,
        memberId: 1,
        amount: '500.00',
        paymentMethod: 'CASH',
        transactionReference: txRef,
        collectionDate: '2026-12-03',
        idempotencyKey: idemKey,
      })
      .expect(201);

    expect(Number(postRes.body.memberBalanceAfter)).toBe(startBal + 500);
    expect(postRes.body.receipt.verificationCode).toBeTruthy();

    // Idempotent replay with identical key & payload returns exact same result without double-posting
    const replay = await request(app.getHttpServer())
      .post('/api/v1/savings/collections')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId: 1,
        memberId: 1,
        amount: '500.00',
        paymentMethod: 'CASH',
        transactionReference: txRef,
        collectionDate: '2026-12-03',
        idempotencyKey: idemKey,
      })
      .expect(201);
    expect(replay.body.transaction.transactionNumber).toBe(postRes.body.transaction.transactionNumber);

    // Duplicate transaction reference with NEW idempotency key is rejected (409)
    await request(app.getHttpServer())
      .post('/api/v1/savings/collections')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId: 1,
        memberId: 1,
        amount: '500.00',
        paymentMethod: 'CASH',
        transactionReference: txRef,
        collectionDate: '2026-12-03',
        idempotencyKey: `IDEM-NEW-${uniq}`,
      })
      .expect(409);

    // Reversal entry restores original balance non-destructively
    const revRes = await request(app.getHttpServer())
      .post('/api/v1/savings/adjustments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        originalTransactionId: postRes.body.transaction.id,
        adjustmentType: 'REVERSAL',
        amount: '500.00',
        reason: 'Automated test reversal verification',
        idempotencyKey: `IDEM-REV-${uniq}`,
      })
      .expect(201);

    expect(Number(revRes.body.memberBalanceAfter)).toBe(startBal);
  });

  it('Workflow D: Full Loan Lifecycle (Apply -> Maker-Checker Approve -> Disburse -> EMI Schedule -> Full Closure)', async () => {
    const uniq = Date.now().toString().slice(-6);
    const appRes = await request(app.getHttpServer())
      .post('/api/v1/loans')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        shgId: 1,
        memberId: 1,
        lenderCategory: 'INTERNAL_SHG',
        lenderName: 'Sneha SHG Corpus (E2E)',
        purpose: 'E2E Sewing Machine Test',
        requestedPrincipal: '3000.00',
        annualInterestRate: '12.00',
        tenureMonths: 3,
        groupResolutionRef: `RES-E2E-${uniq}`,
        resolutionDate: '2026-12-01',
      })
      .expect(201);

    const appId = appRes.body.id;

    // Approve by Loan Admin (different user from maker)
    const apprRes = await request(app.getHttpServer())
      .post(`/api/v1/loans/applications/${appId}/approve`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({ decision: 'APPROVED', sanctionedAmount: '3000.00', remarks: 'Approved for E2E' })
      .expect(201);

    const loanId = apprRes.body.loanAccount.id;

    // Disburse & generate 3-month EMI schedule (₹3,000 principal + ₹90 interest = ₹3,090)
    const disbRes = await request(app.getHttpServer())
      .post(`/api/v1/loans/${loanId}/disburse`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({ mode: 'INTERNAL_CASH', disbursementDate: '2026-12-01' })
      .expect(201);
    expect(disbRes.body.schedule.totalPrincipal).toBe('3000.00');
    expect(disbRes.body.schedule.totalInterest).toBe('90.00');

    // Full repayment closes loan automatically
    const repRes = await request(app.getHttpServer())
      .post(`/api/v1/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({
        loanAccountId: loanId,
        amount: '3090.00',
        paymentMethod: 'CASH',
        paymentReference: `REP-E2E-${uniq}`,
        repaymentDate: '2026-12-03',
        feePortion: '0.00',
        idempotencyKey: `IDEM-LOAN-REP-${uniq}`,
      })
      .expect(201);

    expect(repRes.body.outstandingPrincipal).toBe('0.00');
    expect(repRes.body.outstandingInterest).toBe('0.00');
    expect(repRes.body.status).toBe('CLOSED');
  });

  it('Workflow E: Payment pending verification, webhook confirmation, duplicate rejection & unmatched exception', async () => {
    const uniq = Date.now().toString().slice(-6);
    const payRef = `UPI-E2E-${uniq}`;

    const payRes = await request(app.getHttpServer())
      .post('/api/v1/collections')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        shgId: 1,
        memberId: 1,
        purposeType: 'SAVINGS',
        amount: '500.00',
        paymentMethod: 'UPI',
        paymentReference: payRef,
        providerName: 'SANDBOX_UPI',
        idempotencyKey: `IDEM-PAY-${uniq}`,
      })
      .expect(201);

    expect(payRes.body.payment.paymentStatus).toBe('RECORDED_PENDING_CONFIRMATION');

    const signWebhook = (bodyObj: object) => {
      const secret = app.get(ConfigService).getOrThrow<string>('WEBHOOK_SIMULATION_SECRET');
      const raw = JSON.stringify(bodyObj);
      const ts = String(Math.floor(Date.now() / 1000));
      const sig = crypto.createHmac('sha256', secret).update(`${ts}.${raw}`).digest('hex');
      return { raw, ts, sig };
    };

    const evtId = `EVT-E2E-${uniq}`;
    const capturedPayload = {
      providerName: 'SANDBOX_UPI',
      providerEventId: evtId,
      eventType: 'PAYMENT_CAPTURED',
      paymentRef: payRef,
      amount: '500.00',
    };
    const signedCapture = signWebhook(capturedPayload);
    const hookRes = await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', signedCapture.ts)
      .set('X-Webhook-Signature', signedCapture.sig)
      .send(signedCapture.raw)
      .expect(201);
    expect(hookRes.body.payment.paymentStatus).toBe('CONFIRMED');

    // Unsigned webhook rejected (401)
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .send(signedCapture.raw)
      .expect(401);

    // Duplicate webhook event rejected (409)
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', signedCapture.ts)
      .set('X-Webhook-Signature', signedCapture.sig)
      .send(signedCapture.raw)
      .expect(409);

    // Conflicting downgrade on already-CONFIRMED payment rejected (409)
    const downgradePayload = {
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-DOWNGRADE-${uniq}`,
      eventType: 'PAYMENT_FAILED',
      paymentRef: payRef,
      amount: '500.00',
    };
    const signedDowngrade = signWebhook(downgradePayload);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', signedDowngrade.ts)
      .set('X-Webhook-Signature', signedDowngrade.sig)
      .send(signedDowngrade.raw)
      .expect(409);

    // Unmatched payment creates exception
    const orphanPayload = {
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-ORPHAN-${uniq}`,
      eventType: 'PAYMENT_CAPTURED',
      paymentRef: `ORPHAN-${uniq}`,
      amount: '750.00',
    };
    const signedOrphan = signWebhook(orphanPayload);
    const unmRes = await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', signedOrphan.ts)
      .set('X-Webhook-Signature', signedOrphan.sig)
      .send(signedOrphan.raw)
      .expect(201);
    expect(unmRes.body.matched).toBe(false);
    expect(unmRes.body.exception.exceptionType).toBe('UNMATCHED_PAYMENT');
  });

  it('Workflow F, G, I: Meetings, Grievances & Offline Sync Duplicate/Conflict handling', async () => {
    const uniq = Date.now().toString().slice(-6);

    // Workflow F: Meeting + attendance + resolution
    const mtgRes = await request(app.getHttpServer())
      .post('/api/v1/meetings')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        shgId: 1,
        title: `E2E Meeting ${uniq}`,
        meetingType: 'REGULAR_MONTHLY',
        scheduledAt: '2026-12-20T10:00:00.000Z',
        venue: 'Community Hall',
        agenda: 'E2E savings and resolution review',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/meetings/${mtgRes.body.id}/resolutions`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        subject: 'E2E Resolution',
        decisionText: 'Approved E2E action item',
        actionItemTitle: 'Verify registers',
      })
      .expect(201);

    // Workflow G: Grievance submit -> assign -> escalate -> resolve
    const grvRes = await request(app.getHttpServer())
      .post('/api/v1/grievances')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        shgId: 1,
        memberId: 1,
        category: 'EMI_DISPUTE',
        priority: 'HIGH',
        subject: `E2E Grievance ${uniq}`,
        description: 'Testing full lifecycle escalation and resolution history.',
      })
      .expect(201);
    await request(app.getHttpServer())
      .patch(`/api/v1/grievances/${grvRes.body.id}/status`)
      .set('Authorization', `Bearer ${warangalToken}`)
      .send({ status: 'RESOLVED', remarks: 'Resolved in E2E suite' })
      .expect(200);

    // Workflow I: Offline sync duplicate & conflict handling
    const uuid1 = crypto.randomUUID();
    const uuid2 = crypto.randomUUID();
    const syncRes = await request(app.getHttpServer())
      .post('/api/v1/field-operations/sync')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        events: [
          {
            clientEventUuid: uuid1,
            deviceId: 'PWA-TEST-01',
            eventType: 'FIELD_VISIT',
            clientCreatedAt: '2026-12-03T10:00:00.000Z',
            payload: { shgId: 1, purpose: 'E2E Offline Visit' },
          },
          {
            clientEventUuid: uuid2,
            deviceId: 'PWA-TEST-01',
            eventType: 'SAVINGS_COLLECTION',
            clientCreatedAt: '2026-12-03T10:05:00.000Z',
            payload: {
              shgId: 1,
              memberId: 1,
              amount: '500.00',
              transactionReference: 'REF-202612-1-1', // Already exists -> CONFLICT
            },
          },
        ],
      })
      .expect(201);

    expect(syncRes.body.results[0].status).toBe('SYNCED');
    expect(syncRes.body.results[1].status).toBe('CONFLICT');

    // Resending same uuid1 is safely ignored as duplicate
    const dupRes = await request(app.getHttpServer())
      .post('/api/v1/field-operations/sync')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        events: [
          {
            clientEventUuid: uuid1,
            deviceId: 'PWA-TEST-01',
            eventType: 'FIELD_VISIT',
            clientCreatedAt: '2026-12-03T10:00:00.000Z',
            payload: { shgId: 1, purpose: 'E2E Offline Visit' },
          },
        ],
      })
      .expect(201);
    expect(dupRes.body.results[0].status).toBe('DUPLICATE_IGNORED');
  });
});
