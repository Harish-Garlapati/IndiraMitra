import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as crypto from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('SakhiSetu Phase 4D — GL Reconciliation, Reversals & Financial Correctness E2E', () => {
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

  const signWebhook = (rawBody: string) => {
    const ts = String(Math.floor(Date.now() / 1000));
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
    financeToken = (await loginAs('finance_admin')).accessToken;
    loanAdminToken = (await loginAs('loan_admin')).accessToken;
    foToken = (await loginAs('field_officer1')).accessToken;
  }, 60000);

  afterAll(async () => {
    await app.close();
  });

  it('reproduces seeded-data reconciliation gaps non-destructively without altering any seeded balance', async () => {
    const preAudit = await request(app.getHttpServer())
      .get('/api/v1/reconciliation/ledger-audit')
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(200);

    expect(preAudit.body.readOnlyNonMutating).toBe(true);
    expect(preAudit.body.summary.financialAccountBalancesSynchronized).toBe(false);
    expect(preAudit.body.summary.byStatus.MISSING_JOURNAL).toBeGreaterThan(0);

    // Confirm calling audit did NOT overwrite seeded financial_accounts.balance
    const cashAcc = await prisma.financialAccount.findUniqueOrThrow({ where: { code: '1001-CASH' } });
    expect(Number(cashAcc.balance.toString())).toBe(0);
  });

  it('enforces savings reversal aggregate parity, rejects repeated/concurrent reversals & duplicates, and maintains GL balance sync', async () => {
    const shgRes = await request(app.getHttpServer())
      .post('/api/v1/shgs')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        name: `P4D Savings SHG ${uniq}`,
        groupCode: `SHG-4D-SAV-${uniq}`,
        classification: 'RURAL',
        formationDate: '2026-12-01',
        monthlySavingsTarget: '400.00',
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
        fullName: `P4D Member ${uniq}`,
        guardianName: 'Guardian',
        phone: `9555${String(Math.floor(100000 + Math.random() * 899999))}`,
        dateOfBirth: '1993-02-14',
        designation: 'MEMBER',
        consentAccepted: true,
      })
      .expect(201);
    const memId = memRes.body.id as number;

    await prisma.savingsSchedule.create({
      data: {
        shgId,
        periodMonth: '2026-12',
        dueDate: new Date('2026-12-10T00:00:00.000Z'),
        targetPerMember: '400.00',
        expectedTotal: '400.00',
        collectedTotal: '0.00',
        status: 'PENDING',
      },
    });

    const cashBefore = Number(
      (await prisma.financialAccount.findUniqueOrThrow({ where: { code: '1001-CASH' } })).balance.toString(),
    );

    // 1. Concurrent collection with distinct keys & distinct references -> optimistic lock allows clean serialization or 409; duplicate ref is always 409
    const colRef = `SAV-4D-${uniq}`;
    const colRes = await request(app.getHttpServer())
      .post('/api/v1/savings/collections')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId,
        memberId: memId,
        amount: '400.00',
        paymentMethod: 'CASH',
        transactionReference: colRef,
        collectionDate: '2026-12-04',
        idempotencyKey: `IDEM-4D-COL-${uniq}`,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/savings/collections')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId,
        memberId: memId,
        amount: '400.00',
        paymentMethod: 'CASH',
        transactionReference: colRef,
        collectionDate: '2026-12-04',
        idempotencyKey: `IDEM-4D-COL-DUP-${uniq}`,
      })
      .expect(409);

    const cashMid = Number(
      (await prisma.financialAccount.findUniqueOrThrow({ where: { code: '1001-CASH' } })).balance.toString(),
    );
    expect(cashMid).toBe(cashBefore + 400);

    // 2. Concurrent reversals on same deposit -> [201, 409] ONLY ONE reversal succeeds
    const [revA, revB] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/savings/adjustments')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          originalTransactionId: colRes.body.transaction.id,
          adjustmentType: 'REVERSAL',
          amount: '400.00',
          reason: 'Concurrent reversal test A',
          idempotencyKey: `IDEM-4D-REVA-${uniq}`,
        }),
      request(app.getHttpServer())
        .post('/api/v1/savings/adjustments')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          originalTransactionId: colRes.body.transaction.id,
          adjustmentType: 'REVERSAL',
          amount: '400.00',
          reason: 'Concurrent reversal test B',
          idempotencyKey: `IDEM-4D-REVB-${uniq}`,
        }),
    ]);
    expect([revA.status, revB.status].sort((a, b) => a - b)).toEqual([201, 409]);

    // 3. Repeated sequential reversal -> 409 Conflict
    await request(app.getHttpServer())
      .post('/api/v1/savings/adjustments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        originalTransactionId: colRes.body.transaction.id,
        adjustmentType: 'REVERSAL',
        amount: '400.00',
        reason: 'Repeated reversal attempt',
        idempotencyKey: `IDEM-4D-REV-REP-${uniq}`,
      })
      .expect(409);

    // Concurrent duplicate transaction collection with same idempotencyKey + concurrent adjustments race
    const concColKey = `IDEM-4D-CC-${uniq}`;
    const [cc1, cc2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/savings/collections')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          shgId,
          memberId: memId,
          amount: '150.00',
          paymentMethod: 'CASH',
          transactionReference: `SAV-4D-CC-${uniq}`,
          collectionDate: '2026-12-04',
          idempotencyKey: concColKey,
        }),
      request(app.getHttpServer())
        .post('/api/v1/savings/collections')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          shgId,
          memberId: memId,
          amount: '150.00',
          paymentMethod: 'CASH',
          transactionReference: `SAV-4D-CC-${uniq}`,
          collectionDate: '2026-12-04',
          idempotencyKey: concColKey,
        }),
    ]);
    expect(cc1.status).toBe(201);
    expect(cc2.status).toBe(201);
    expect([cc1.body.idempotentReplay, cc2.body.idempotentReplay].sort()).toEqual([false, true]);

    const [adjA, adjB] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/savings/adjustments')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          originalTransactionId: cc1.body.transaction.id,
          adjustmentType: 'CORRECTION_CREDIT',
          amount: '25.00',
          reason: 'Concurrent correction A',
          idempotencyKey: `IDEM-4D-CADJA-${uniq}`,
        }),
      request(app.getHttpServer())
        .post('/api/v1/savings/adjustments')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          originalTransactionId: cc1.body.transaction.id,
          adjustmentType: 'CORRECTION_CREDIT',
          amount: '25.00',
          reason: 'Concurrent correction B',
          idempotencyKey: `IDEM-4D-CADJB-${uniq}`,
        }),
    ]);
    const adjSuccessCount = [adjA.status, adjB.status].filter((s) => s === 201).length;
    expect(adjSuccessCount).toBeGreaterThanOrEqual(1);
    const expectedBal = 150 + adjSuccessCount * 25;

    const memAcc = await prisma.savingsAccount.findFirstOrThrow({
      where: { shgId, memberId: memId, accountScope: 'MEMBER' },
    });
    const corpAcc = await prisma.savingsAccount.findFirstOrThrow({
      where: { shgId, accountScope: 'SHG_CORPUS' },
    });
    expect(Number(memAcc.currentBalance.toString())).toBe(expectedBal);
    expect(Number(memAcc.totalDeposited.toString())).toBe(expectedBal);
    expect(Number(corpAcc.currentBalance.toString())).toBe(expectedBal);
    expect(Number(corpAcc.totalDeposited.toString())).toBe(expectedBal);

    const cashAfter = Number(
      (await prisma.financialAccount.findUniqueOrThrow({ where: { code: '1001-CASH' } })).balance.toString(),
    );
    expect(cashAfter).toBe(cashBefore + expectedBal);

    // Original deposit JE remains intact and distinct from compensating reversal JE
    const origJe = await prisma.journalEntry.findFirstOrThrow({
      where: { referenceType: 'SAVINGS_TRANSACTION', referenceId: colRes.body.transaction.id },
      include: { lines: true },
    });
    expect(origJe.lines).toHaveLength(2);

    const shgCleanAudit = await request(app.getHttpServer())
      .get(`/api/v1/reconciliation/ledger-audit?shgId=${shgId}`)
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(200);
    expect(shgCleanAudit.body.summary.totalDiscrepancies).toBe(0);
    expect(shgCleanAudit.body.summary.subledgerBalancesConsistent).toBe(true);
    expect(shgCleanAudit.body.summary.reversalsComplete).toBe(true);
  });

  it('routes external STREE_NIDHI loans to 2101-EXT-LOANS, separates 4002-FEES from 4001-INT, blocks concurrent repayments & catches settlement/JE faults', async () => {
    const shgRes = await request(app.getHttpServer())
      .post('/api/v1/shgs')
      .set('Authorization', `Bearer ${foToken}`)
      .send({
        name: `P4D Loan SHG ${uniq}`,
        groupCode: `SHG-4D-LN-${uniq}`,
        classification: 'RURAL',
        formationDate: '2026-12-01',
        monthlySavingsTarget: '500.00',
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
        fullName: `P4D Borrower ${uniq}`,
        guardianName: 'Guardian',
        phone: `9444${String(Math.floor(100000 + Math.random() * 899999))}`,
        dateOfBirth: '1990-07-10',
        designation: 'MEMBER',
        consentAccepted: true,
      })
      .expect(201);
    const memId = memRes.body.id as number;

    const bankAccBefore = Number(
      (await prisma.financialAccount.findUniqueOrThrow({ where: { code: '1002-BANK' } })).balance.toString(),
    );

    // 1. Apply + Approve + Disburse STREE_NIDHI external loan (must credit 2101-EXT-LOANS, NOT 1002-BANK)
    const appRes = await request(app.getHttpServer())
      .post('/api/v1/loans')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        shgId,
        memberId: memId,
        lenderCategory: 'STREE_NIDHI',
        lenderName: `Stree Nidhi Federation ${uniq}`,
        purpose: 'External loan GL check',
        requestedPrincipal: '3000.00',
        annualInterestRate: '12.00',
        tenureMonths: 3,
        groupResolutionRef: `RES-4D-${uniq}`,
        resolutionDate: '2026-12-01',
      })
      .expect(201);

    const apprRes = await request(app.getHttpServer())
      .post(`/api/v1/loans/applications/${appRes.body.id}/approve`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({ decision: 'APPROVED', sanctionedAmount: '3000.00', remarks: 'External loan approved' })
      .expect(201);
    const loanId = apprRes.body.loanAccount.id as number;

    const disbRes = await request(app.getHttpServer())
      .post(`/api/v1/loans/${loanId}/disburse`)
      .set('Authorization', `Bearer ${loanAdminToken}`)
      .send({ mode: 'STREE_NIDHI_TRF', disbursementDate: '2026-12-02' })
      .expect(201);

    const bankAccAfterDisb = Number(
      (await prisma.financialAccount.findUniqueOrThrow({ where: { code: '1002-BANK' } })).balance.toString(),
    );
    expect(bankAccAfterDisb).toBe(bankAccBefore);

    const disbJe = await prisma.journalEntry.findFirstOrThrow({
      where: { referenceType: 'LOAN_DISBURSEMENT', referenceId: disbRes.body.disbursement.id },
      include: { lines: { include: { financialAccount: true } } },
    });
    expect(
      disbJe.lines.some((l) => l.financialAccount.code === '2101-EXT-LOANS' && Number(l.credit.toString()) === 3000),
    ).toBe(true);

    // 2. Add a feeDue = 25.00 onto EMI #1 (verifying 4002-FEES separation from 4001-INT upon repayment)
    const sched = await prisma.loanSchedule.findFirstOrThrow({
      where: { loanAccountId: loanId },
      include: { installments: { orderBy: { installmentNumber: 'asc' } } },
    });
    await prisma.emiSchedule.update({
      where: { id: sched.installments[0].id },
      data: { feeDue: '25.00', totalDue: '1055.00' },
    });
    await prisma.loanAccount.update({
      where: { id: loanId },
      data: { outstandingFees: '25.00' },
    });

    // Concurrent duplicate repayment reference race -> [201, 409]
    const repRef = `REP-4D-${uniq}`;
    const [r1, r2] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/v1/loans/${loanId}/repayments`)
        .set('Authorization', `Bearer ${loanAdminToken}`)
        .send({
          loanAccountId: loanId,
          amount: '1055.00',
          paymentMethod: 'UPI',
          paymentReference: repRef,
          repaymentDate: '2026-12-04',
          feePortion: '25.00',
          idempotencyKey: `IDEM-4D-R1-${uniq}`,
        }),
      request(app.getHttpServer())
        .post(`/api/v1/loans/${loanId}/repayments`)
        .set('Authorization', `Bearer ${loanAdminToken}`)
        .send({
          loanAccountId: loanId,
          amount: '1055.00',
          paymentMethod: 'UPI',
          paymentReference: repRef,
          repaymentDate: '2026-12-04',
          feePortion: '25.00',
          idempotencyKey: `IDEM-4D-R2-${uniq}`,
        }),
    ]);
    expect([r1.status, r2.status].sort((a, b) => a - b)).toEqual([201, 409]);

    const repRecord = await prisma.loanRepayment.findUniqueOrThrow({ where: { paymentReference: repRef } });
    const repJe = await prisma.journalEntry.findFirstOrThrow({
      where: { referenceType: 'LOAN_REPAYMENT', referenceId: repRecord.id },
      include: { lines: { include: { financialAccount: true } } },
    });
    expect(
      repJe.lines.some((l) => l.financialAccount.code === '4002-FEES' && Number(l.credit.toString()) === 25),
    ).toBe(true);
    expect(
      repJe.lines.some((l) => l.financialAccount.code === '4001-INT' && Number(l.credit.toString()) === 30),
    ).toBe(true);

    // 3. Pending UPI savings collection followed by FAILED webhook + AMOUNT_MISMATCH webhook -> audit flags MISMATCH
    const failUpiRef = `UPI-4D-FAIL-${uniq}`;
    await request(app.getHttpServer())
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId,
        memberId: memId,
        purposeType: 'SAVINGS',
        amount: '500.00',
        paymentMethod: 'UPI',
        paymentReference: failUpiRef,
        providerName: 'SANDBOX_UPI',
        idempotencyKey: `IDEM-4D-PF-${uniq}`,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/savings/collections')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId,
        memberId: memId,
        amount: '500.00',
        paymentMethod: 'UPI',
        transactionReference: failUpiRef,
        collectionDate: '2026-12-04',
        idempotencyKey: `IDEM-4D-SF-${uniq}`,
      })
      .expect(201);

    const failHookRaw = JSON.stringify({
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-4D-FAIL-${uniq}`,
      eventType: 'PAYMENT_FAILED',
      paymentRef: failUpiRef,
      amount: '500.00',
    });
    const failSig = signWebhook(failHookRaw);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', failSig.ts)
      .set('X-Webhook-Signature', failSig.sig)
      .send(failHookRaw)
      .expect(201);

    // Incorrect payment amount webhook check
    const mismatchRef = `UPI-4D-MIS-${uniq}`;
    await request(app.getHttpServer())
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        shgId,
        memberId: memId,
        purposeType: 'SAVINGS',
        amount: '500.00',
        paymentMethod: 'UPI',
        paymentReference: mismatchRef,
        providerName: 'SANDBOX_UPI',
        idempotencyKey: `IDEM-4D-MIS-${uniq}`,
      })
      .expect(201);

    const misRaw = JSON.stringify({
      providerName: 'SANDBOX_UPI',
      providerEventId: `EVT-4D-MIS-${uniq}`,
      eventType: 'PAYMENT_CAPTURED',
      paymentRef: mismatchRef,
      amount: '350.00',
    });
    const misSig = signWebhook(misRaw);
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Webhook-Timestamp', misSig.ts)
      .set('X-Webhook-Signature', misSig.sig)
      .send(misRaw)
      .expect(201);

    const shgFaultAudit = await request(app.getHttpServer())
      .get(`/api/v1/reconciliation/ledger-audit?shgId=${shgId}`)
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(200);
    expect(shgFaultAudit.body.summary.paymentSettlementConsistent).toBe(false);
    expect(
      shgFaultAudit.body.discrepancies.some(
        (d: { checkType: string; status: string }) =>
          d.checkType === 'PAYMENT_SETTLEMENT_PARITY' && d.status === 'MISMATCH',
      ),
    ).toBe(true);

    // 4. Inject an orphan JournalEntry & a misclassified external loan JE on this disposable DB
    const cashAcc = await prisma.financialAccount.findUniqueOrThrow({ where: { code: '1001-CASH' } });
    const savAcc = await prisma.financialAccount.findUniqueOrThrow({ where: { code: '2001-SAVINGS' } });
    const orphanJe = await prisma.journalEntry.create({
      data: {
        entryNumber: `JE-4D-ORPHAN-${uniq}`,
        referenceType: 'SAVINGS_TRANSACTION',
        referenceId: 999999,
        entryDate: new Date(),
        narration: 'Adversarial orphan journal entry',
        postedByUserId: 1,
      },
    });
    await prisma.journalEntryLine.createMany({
      data: [
        { journalEntryId: orphanJe.id, financialAccountId: cashAcc.id, debit: '100.00', credit: '0.00' },
        { journalEntryId: orphanJe.id, financialAccountId: savAcc.id, debit: '0.00', credit: '100.00' },
      ],
    });

    // Simulate historical seeded loanAccount #1 (STREE_NIDHI) mis-credited to 1002-BANK
    const seededExtDisb = await prisma.loanDisbursement.findFirstOrThrow({
      where: { loanAccount: { lenderCategory: 'STREE_NIDHI' }, id: { not: disbRes.body.disbursement.id } },
    });
    const bankAcc = await prisma.financialAccount.findUniqueOrThrow({ where: { code: '1002-BANK' } });
    const loanAcc = await prisma.financialAccount.findUniqueOrThrow({ where: { code: '1101-LOANS' } });
    const badExtJe = await prisma.journalEntry.create({
      data: {
        entryNumber: `JE-4D-MISCLASS-${uniq}`,
        referenceType: 'LOAN_DISBURSEMENT',
        referenceId: seededExtDisb.id,
        entryDate: new Date(),
        narration: 'Adversarial misclassified external loan disbursement',
        postedByUserId: 1,
      },
    });
    await prisma.journalEntryLine.createMany({
      data: [
        { journalEntryId: badExtJe.id, financialAccountId: loanAcc.id, debit: seededExtDisb.amount, credit: '0.00' },
        { journalEntryId: badExtJe.id, financialAccountId: bankAcc.id, debit: '0.00', credit: seededExtDisb.amount },
      ],
    });

    const fullAudit = await request(app.getHttpServer())
      .get('/api/v1/reconciliation/ledger-audit')
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(200);
    expect(fullAudit.body.summary.byStatus.ORPHAN_JOURNAL).toBeGreaterThanOrEqual(1);
    expect(fullAudit.body.summary.byStatus.MISCLASSIFIED_ACCOUNT).toBeGreaterThanOrEqual(1);
    expect(fullAudit.body.summary.accountClassificationValid).toBe(false);
  });
});
