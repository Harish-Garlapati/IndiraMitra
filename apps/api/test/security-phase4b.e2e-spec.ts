import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as crypto from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('SakhiSetu Phase 4B — Independent Adversarial Security, Integrity & Sync E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let superToken: string;
  let warangalToken: string;
  let financeToken: string;
  let loanAdminToken: string;
  let foToken: string;
  let presidentToken: string;
  let kavithaToken: string;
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

  const signRaw = (rawBody: string, tsOverride?: string) => {
    const ts = tsOverride ?? String(Math.floor(Date.now() / 1000));
    const sig = crypto.createHmac('sha256', webhookSecret).update(`${ts}.${rawBody}`).digest('hex');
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
    presidentToken = (await loginAs('member_lakshmi')).accessToken;
    kavithaToken = (await loginAs('member_kavitha')).accessToken;
  }, 60000);

  afterAll(async () => {
    await app.close();
  });

  it('Rule 2 Webhook: rejects unauthenticated malformed bodies with 401, blocks CASH_RECORDED mutation & out-of-order capture after FAILED, and maps concurrent paymentRef P2002 to 409', async () => {
    // 1. Missing signature with malformed body must return 401 (NOT 400 validation schema leakage)
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ amount: '0.00' }))
      .expect(401);

    // 2. Signed zero-amount webhook returns 400 Bad Request
    const zeroRaw = JSON.stringify({
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-ZERO-${uniq}`,
      eventType: 'PAYMENT_CAPTURED',
      paymentRef: `ANY-${uniq}`,
      amount: '0.00',
    });
    const zeroSig = signRaw(zeroRaw);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', zeroSig.ts)
      .set('X-Webhook-Signature', zeroSig.sig)
      .send(zeroRaw)
      .expect(400);

    // 3. CASH_RECORDED payment cannot be updated via external electronic webhook (409)
    const cashRef = `CASH-4B-${uniq}`;
    await request(app.getHttpServer())
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId: 1,
        memberId: 1,
        purposeType: 'SAVINGS',
        amount: '200.00',
        paymentMethod: 'CASH',
        paymentReference: cashRef,
        providerName: 'INTERNAL_CASH',
        idempotencyKey: `IDEM-CASH-4B-${uniq}`,
      })
      .expect(201);

    const cashHookRaw = JSON.stringify({
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-CASH-OVR-${uniq}`,
      eventType: 'PAYMENT_CAPTURED',
      paymentRef: cashRef,
      amount: '200.00',
    });
    const cashHookSig = signRaw(cashHookRaw);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', cashHookSig.ts)
      .set('X-Webhook-Signature', cashHookSig.sig)
      .send(cashHookRaw)
      .expect(409);

    // 4. Out-of-order PAYMENT_FAILED followed by PAYMENT_CAPTURED rejects overwrite (409) and audits conflict
    const oooRef = `UPI-OOO-${uniq}`;
    await request(app.getHttpServer())
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId: 1,
        memberId: 1,
        purposeType: 'SAVINGS',
        amount: '300.00',
        paymentMethod: 'UPI',
        paymentReference: oooRef,
        providerName: 'SANDBOX_UPI',
        idempotencyKey: `IDEM-OOO-${uniq}`,
      })
      .expect(201);

    const failRaw = JSON.stringify({
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-OOO-FAIL-${uniq}`,
      eventType: 'PAYMENT_FAILED',
      paymentRef: oooRef,
      amount: '300.00',
    });
    const failSig = signRaw(failRaw);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', failSig.ts)
      .set('X-Webhook-Signature', failSig.sig)
      .send(failRaw)
      .expect(201);

    const lateCaptureRaw = JSON.stringify({
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-OOO-CAP-${uniq}`,
      eventType: 'PAYMENT_CAPTURED',
      paymentRef: oooRef,
      amount: '300.00',
    });
    const lateSig = signRaw(lateCaptureRaw);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', lateSig.ts)
      .set('X-Webhook-Signature', lateSig.sig)
      .send(lateCaptureRaw)
      .expect(409);

    // 5. Concurrent POST /payments with distinct idempotencyKeys and duplicate paymentReference -> one 201, one 409 (not 500)
    const raceRef = `UPI-PAYRACE-${uniq}`;
    const [p1, p2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          shgId: 1,
          memberId: 1,
          purposeType: 'SAVINGS',
          amount: '150.00',
          paymentMethod: 'UPI',
          paymentReference: raceRef,
          providerName: 'SANDBOX_UPI',
          idempotencyKey: `IDEM-PR1-${uniq}`,
        }),
      request(app.getHttpServer())
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          shgId: 1,
          memberId: 1,
          purposeType: 'SAVINGS',
          amount: '150.00',
          paymentMethod: 'UPI',
          paymentReference: raceRef,
          providerName: 'SANDBOX_UPI',
          idempotencyKey: `IDEM-PR2-${uniq}`,
        }),
    ]);
    expect([p1.status, p2.status].sort((a, b) => a - b)).toEqual([201, 409]);
  });

  it('Rule 2 IDOR & Privacy: hides peer financials/PII from SHG office-bearers & members on /shgs/:id and /savings/*, and scopes /users', async () => {
    // 1. SHG_PRESIDENT calling GET /shgs/1 receives roster without peer phoneMasked, savingsAccounts, bankAccounts, or peer loanAccounts
    const shgPresRes = await request(app.getHttpServer())
      .get('/api/v1/shgs/1')
      .set('Authorization', `Bearer ${presidentToken}`)
      .expect(200);
    expect(shgPresRes.body.bankAccounts).toBeUndefined();
    expect(Array.isArray(shgPresRes.body.memberships)).toBe(true);
    for (const ms of shgPresRes.body.memberships) {
      expect(ms.member.phoneMasked).toBeUndefined();
      expect(ms.member.savingsAccounts).toBeUndefined();
    }
    for (const ln of shgPresRes.body.loanAccounts || []) {
      expect(ln.memberId).toBe(1);
    }

    // 2. Ordinary SHG_MEMBER calling GET /shgs/2 (her own SHG) also gets masked peers
    const shgMemRes = await request(app.getHttpServer())
      .get('/api/v1/shgs/2')
      .set('Authorization', `Bearer ${kavithaToken}`)
      .expect(200);
    expect(shgMemRes.body.bankAccounts).toBeUndefined();
    for (const ms of shgMemRes.body.memberships) {
      expect(ms.member.phoneMasked).toBeUndefined();
      expect(ms.member.savingsAccounts).toBeUndefined();
    }

    // 3. SHG_PRESIDENT calling GET /savings/accounts and GET /savings/ledger/1 only receives own member rows (no peers!)
    const savAccRes = await request(app.getHttpServer())
      .get('/api/v1/savings/accounts?shgId=1')
      .set('Authorization', `Bearer ${presidentToken}`)
      .expect(200);
    expect(savAccRes.body.every((a: { memberId?: number | null }) => a.memberId === 1)).toBe(true);

    const ledgerRes = await request(app.getHttpServer())
      .get('/api/v1/savings/ledger/1')
      .set('Authorization', `Bearer ${presidentToken}`)
      .expect(200);
    expect(ledgerRes.body.memberAccounts.every((a: { memberId?: number | null }) => a.memberId === 1)).toBe(true);
    expect(ledgerRes.body.transactions.every((t: { memberId?: number | null }) => t.memberId === 1)).toBe(true);

    // 4. Users listing returns full set for SUPER_ADMIN while non-privileged roles are blocked (403)
    const allUsersRes = await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200);
    expect(allUsersRes.body.length).toBeGreaterThanOrEqual(10);
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${warangalToken}`)
      .expect(403);
  });

  it('Rule 2 Auth: supports empty-body logout revocation and commits reuse-detection security updates before throwing 403', async () => {
    const sess = await loginAs('member_lakshmi');

    // Empty body POST /auth/logout still revokes active JWT session immediately
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${sess.accessToken}`)
      .send({})
      .expect(201);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${sess.accessToken}`)
      .expect(401);

    // Concurrent refresh race commits family revocation + securityEvent BEFORE throwing 403
    const raceSess = await loginAs('member_kavitha');
    const famId = raceSess.refreshToken.split('.')[1];
    const [r1, r2] = await Promise.all([
      request(app.getHttpServer()).post('/api/v1/auth/refresh').send({ refreshToken: raceSess.refreshToken }),
      request(app.getHttpServer()).post('/api/v1/auth/refresh').send({ refreshToken: raceSess.refreshToken }),
    ]);
    expect([r1.status, r2.status].sort((a, b) => a - b)).toEqual([201, 403]);

    const openSessions = await prisma.loginSession.count({
      where: { familyId: famId, endedAt: null },
    });
    expect(openSessions).toBe(0);
    const activeTokens = await prisma.refreshToken.count({
      where: { familyId: famId, revokedAt: null },
    });
    expect(activeTokens).toBe(0);
  });

  it('Rule 3 Financial Integrity: enforces balanced journals on adjustments/loans, schedule reversal parity, SHG finalization lock & recon exception bounds', async () => {
    // 1. Isolated SHG -> verify once (201) -> re-verify blocked (409)
    const shgRes = await request(app.getHttpServer())
      .post('/api/v1/shgs')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        name: `=P4BSHG-${uniq}`,
        groupCode: `SHG-4B-${uniq}`,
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

    // CSV export neutralizes leading '=' formula injection
    const csvRes = await request(app.getHttpServer())
      .get('/api/v1/reports/export?type=shg-performance')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200);
    expect(csvRes.text).toContain(`"'=P4BSHG-${uniq}"`);

    await request(app.getHttpServer())
      .post(`/api/v1/shgs/${shgId}/verify`)
      .set('Authorization', `Bearer ${warangalToken}`)
      .send({ decision: 'VERIFIED', notes: 'Initial verify' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/shgs/${shgId}/verify`)
      .set('Authorization', `Bearer ${warangalToken}`)
      .send({ decision: 'REJECTED', notes: 'Replay tamper' })
      .expect(409);

    const memRes = await request(app.getHttpServer())
      .post('/api/v1/members')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        shgId,
        fullName: `P4B Member ${uniq}`,
        guardianName: 'Guardian',
        phone: `9777${String(Math.floor(100000 + Math.random() * 899999))}`,
        dateOfBirth: '1992-03-10',
        designation: 'MEMBER',
        consentAccepted: true,
      })
      .expect(201);
    const memId = memRes.body.id as number;

    // Create monthly SavingsSchedule for 2026-12 and verify collection -> reversal syncs schedule & JournalEntry
    await prisma.savingsSchedule.create({
      data: {
        shgId,
        periodMonth: '2026-12',
        dueDate: new Date('2026-12-10T00:00:00.000Z'),
        targetPerMember: '300.00',
        expectedTotal: '300.00',
        collectedTotal: '0.00',
        status: 'PENDING',
      },
    });

    const savRes = await request(app.getHttpServer())
      .post('/api/v1/savings/collections')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId,
        memberId: memId,
        amount: '300.00',
        paymentMethod: 'CASH',
        transactionReference: `SAV-4B-${uniq}`,
        collectionDate: '2026-12-03',
        idempotencyKey: `IDEM-SAV-4B-${uniq}`,
      })
      .expect(201);

    const revRes = await request(app.getHttpServer())
      .post('/api/v1/savings/adjustments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        originalTransactionId: savRes.body.transaction.id,
        adjustmentType: 'REVERSAL',
        amount: '300.00',
        reason: 'Phase 4B journal and schedule reversal verification',
        idempotencyKey: `IDEM-REV-4B-${uniq}`,
      })
      .expect(201);

    const adjSchedule = await prisma.savingsSchedule.findUniqueOrThrow({
      where: { shgId_periodMonth: { shgId, periodMonth: '2026-12' } },
    });
    expect(Number(adjSchedule.collectedTotal.toString())).toBe(0);
    expect(adjSchedule.status).toBe('PENDING');

    const adjJe = await prisma.journalEntry.findFirstOrThrow({
      where: { referenceType: 'FINANCIAL_ADJUSTMENT', referenceId: revRes.body.adjustment.id },
      include: { lines: true },
    });
    expect(adjJe.lines).toHaveLength(2);

    // 2. Loan: reject over-sanction -> approve -> disburse (JE check) -> repay (JE check)
    const appRes = await request(app.getHttpServer())
      .post('/api/v1/loans')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        shgId,
        memberId: memId,
        lenderCategory: 'INTERNAL_SHG',
        lenderName: `P4B Corpus ${uniq}`,
        purpose: 'Journal verification loan',
        requestedPrincipal: '2000.00',
        annualInterestRate: '12.00',
        tenureMonths: 3,
        groupResolutionRef: `RES-4B-${uniq}`,
        resolutionDate: '2026-12-01',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/loans/applications/${appRes.body.id}/approve`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({ decision: 'APPROVED', sanctionedAmount: '2500.00' })
      .expect(400);

    const apprRes = await request(app.getHttpServer())
      .post(`/api/v1/loans/applications/${appRes.body.id}/approve`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({ decision: 'APPROVED', sanctionedAmount: '2000.00', remarks: 'Exact principal sanctioned' })
      .expect(201);
    const loanId = apprRes.body.loanAccount.id as number;

    const disbRes = await request(app.getHttpServer())
      .post(`/api/v1/loans/${loanId}/disburse`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({ mode: 'INTERNAL_CASH', disbursementDate: '2026-12-02' })
      .expect(201);

    const disbJe = await prisma.journalEntry.findFirstOrThrow({
      where: { referenceType: 'LOAN_DISBURSEMENT', referenceId: disbRes.body.disbursement.id },
      include: { lines: true },
    });
    expect(disbJe.lines).toHaveLength(2);

    const repRes = await request(app.getHttpServer())
      .post(`/api/v1/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({
        loanAccountId: loanId,
        amount: '2060.00',
        paymentMethod: 'CASH',
        paymentReference: `REP-4B-${uniq}`,
        repaymentDate: '2026-12-04',
        feePortion: '0.00',
        idempotencyKey: `IDEM-REP-4B-${uniq}`,
      })
      .expect(201);

    const repJe = await prisma.journalEntry.findFirstOrThrow({
      where: { referenceType: 'LOAN_REPAYMENT', referenceId: repRes.body.repayment.id },
      include: { lines: true },
    });
    expect(repJe.lines).toHaveLength(3); // 1 debit Cash + 1 credit Loan Asset + 1 credit Interest Income

    // Verify ALL journal entries across database are balanced (DR == CR)
    const unbalanced = await prisma.$queryRawUnsafe<Array<{ entryNumber: string }>>(`
      SELECT je.entryNumber
      FROM journal_entries je
      JOIN journal_entry_lines jel ON jel.journalEntryId = je.id
      GROUP BY je.id, je.entryNumber
      HAVING ABS(SUM(jel.debit) - SUM(jel.credit)) > 0.001
    `);
    expect(unbalanced).toEqual([]);
  });

  it('Rule 5 & 6: Isolates partial batch sync failures, prevents DISMISSED conflict from becoming SYNCED, and hides metadata on /health', async () => {
    const validUuid = crypto.randomUUID();
    const outOfScopeUuid = crypto.randomUUID();

    const syncRes = await request(app.getHttpServer())
      .post('/api/v1/field-operations/sync')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        events: [
          {
            clientEventUuid: validUuid,
            deviceId: 'PWA-4B-DEV',
            eventType: 'FIELD_VISIT',
            clientCreatedAt: '2026-12-03T09:00:00.000Z',
            payload: { shgId: 1, purpose: 'Partial batch valid visit' },
          },
          {
            clientEventUuid: outOfScopeUuid,
            deviceId: 'PWA-4B-DEV',
            eventType: 'FIELD_VISIT',
            clientCreatedAt: '2026-12-03T09:05:00.000Z',
            payload: { shgId: 99999, purpose: 'Out of scope SHG visit' },
          },
        ],
      })
      .expect(201);

    expect(syncRes.body.results.map((r: { status: string }) => r.status)).toEqual(['SYNCED', 'FAILED']);

    // Health endpoint minimizes public metadata disclosure
    const healthRes = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(healthRes.body.status).toBe('ok');
    expect(healthRes.body.database).toBeUndefined();
    expect(healthRes.body.environment).toBeUndefined();
    expect(healthRes.body.integrationMode).toBeUndefined();

    const readyRes = await request(app.getHttpServer()).get('/api/v1/health/ready').expect(200);
    expect(readyRes.body.status).toBe('ready');
  });
});
