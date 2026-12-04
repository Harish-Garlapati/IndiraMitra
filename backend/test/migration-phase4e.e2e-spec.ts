import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import { execSync } from 'node:child_process';
import * as crypto from 'node:crypto';
import * as path from 'node:path';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('SakhiSetu Phase 4E — Controlled Historical Migration, Balance Reconstruction & Reversal Coverage E2E', () => {
  let app: INestApplication;
  let appClosed = false;
  let prisma: PrismaService;
  let superToken: string;
  let financeToken: string;
  let memberToken: string;

  const uniq = crypto.randomUUID().slice(0, 8).toUpperCase();

  const loginAs = async (targetApp: INestApplication, username: string) => {
    const res = await request(targetApp.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username, password: 'SakhiDemo@2026!' })
      .expect(201);
    return res.body as { accessToken: string };
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api/v1');
    await app.init();

    prisma = app.get(PrismaService);
    superToken = (await loginAs(app, 'superadmin')).accessToken;
    financeToken = (await loginAs(app, 'finance_admin')).accessToken;
    memberToken = (await loginAs(app, 'member_kavitha')).accessToken;
  }, 60000);

  afterAll(async () => {
    if (!appClosed && app) {
      await app.close();
      appClosed = true;
    }
  });

  it('enforces RBAC & env guardrails and verifies zero writes during dry-run', async () => {
    // 1. Permission boundaries on audit & dry-run endpoints
    await request(app.getHttpServer())
      .get('/api/v1/reconciliation/ledger-audit')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/reconciliation/historical-dry-run')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    const jeBeforeDryRun = await prisma.journalEntry.count();
    const dryRes = await request(app.getHttpServer())
      .get('/api/v1/reconciliation/historical-dry-run')
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(200);

    expect(dryRes.body.dryRunOnly).toBe(true);
    expect(dryRes.body.databaseWriteExecuted).toBe(false);
    expect(dryRes.body.summary.isBatchBalanced).toBe(true);
    expect(await prisma.journalEntry.count()).toBe(jeBeforeDryRun);

    // CSV manifest export check
    const csvRes = await request(app.getHttpServer())
      .get('/api/v1/reconciliation/historical-dry-run?format=csv')
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(200);
    expect(csvRes.text).toContain('DiscrepancyID,Eligibility,SourceType');

    // 2. Apply blocked for finance_admin (403 lacks settings:manage) & blocked for superadmin without ALLOW_HISTORICAL_LEDGER_APPLY=true
    await request(app.getHttpServer())
      .post('/api/v1/reconciliation/historical-apply')
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        approved: true,
        approvalReference: 'GOV-STAGE-4E-TEST-01',
        expectedManifestHash: dryRes.body.manifestHash,
      })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/reconciliation/historical-apply')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        approved: true,
        approvalReference: 'GOV-STAGE-4E-TEST-01',
        expectedManifestHash: dryRes.body.manifestHash,
      })
      .expect(403);
  });

  describe('Isolated DB Historical Apply & Reversal Lineage E2E', () => {
    const prevDbUrl = process.env.DATABASE_URL;
    const baseConn = (prevDbUrl || 'mysql://root:@127.0.0.1:3306/sakhi_setu_phase4e_test').replace(/\/[^/?]+(\?.*)?$/, '');
    const isoDbName = `sakhi_setu_p4e_iso_${uniq.toLowerCase()}`;
    const isoDbUrl = `${baseConn}/${isoDbName}`;
    const apiRoot = path.resolve(__dirname, '..');

    let adminPrisma: PrismaClient;
    let isoApp: INestApplication | undefined;
    let isoPrisma: PrismaService;
    let isoSuperToken: string;
    let isoFinanceToken: string;
    let isoFoToken: string;

    beforeAll(async () => {
      if (!appClosed && app) {
        await app.close();
        appClosed = true;
      }

      adminPrisma = new PrismaClient({
        datasources: { db: { url: prevDbUrl || 'mysql://root:@127.0.0.1:3306/sakhi_setu_phase4e_test' } },
      });
      await adminPrisma.$connect();
      await adminPrisma.$executeRawUnsafe(
        `CREATE DATABASE \`${isoDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
      );

      execSync('npx prisma migrate deploy', {
        cwd: apiRoot,
        env: { ...process.env, DATABASE_URL: isoDbUrl },
        stdio: 'pipe',
      });
      execSync('npx tsx prisma/seed.ts', {
        cwd: apiRoot,
        env: { ...process.env, DATABASE_URL: isoDbUrl },
        stdio: 'pipe',
      });

      process.env.DATABASE_URL = isoDbUrl;
      process.env.ALLOW_HISTORICAL_LEDGER_APPLY = 'true';

      const isoModule: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();
      isoApp = isoModule.createNestApplication({ rawBody: true });
      isoApp.setGlobalPrefix('api/v1');
      await isoApp.init();

      isoPrisma = isoApp.get(PrismaService);
      isoSuperToken = (await loginAs(isoApp, 'superadmin')).accessToken;
      isoFinanceToken = (await loginAs(isoApp, 'finance_admin')).accessToken;
      isoFoToken = (await loginAs(isoApp, 'field_officer1')).accessToken;
    }, 90000);

    afterAll(async () => {
      if (isoApp) await isoApp.close();
      if (prevDbUrl !== undefined) process.env.DATABASE_URL = prevDbUrl;
      else delete process.env.DATABASE_URL;
      delete process.env.ALLOW_HISTORICAL_LEDGER_APPLY;
      if (adminPrisma) {
        await adminPrisma.$executeRawUnsafe(`DROP DATABASE IF EXISTS \`${isoDbName}\``);
        await adminPrisma.$disconnect();
      }
    });

    it('applies approved historical reconstruction idempotently on an isolated DB', async () => {
      if (!isoApp) throw new Error('isoApp not initialized');

      const isoDry = await request(isoApp.getHttpServer())
        .get('/api/v1/reconciliation/historical-dry-run')
        .set('Authorization', `Bearer ${isoFinanceToken}`)
        .expect(200);
      expect(isoDry.body.summary.eligibleCount).toBeGreaterThan(0);

      // Mismatched hash rejected with 409 Conflict
      await request(isoApp.getHttpServer())
        .post('/api/v1/reconciliation/historical-apply')
        .set('Authorization', `Bearer ${isoSuperToken}`)
        .send({
          approved: true,
          approvalReference: 'GOV-STAGE-4E-TEST-01',
          expectedManifestHash: 'f'.repeat(64),
        })
        .expect(409);

      const applyRes = await request(isoApp.getHttpServer())
        .post('/api/v1/reconciliation/historical-apply')
        .set('Authorization', `Bearer ${isoSuperToken}`)
        .send({
          approved: true,
          approvalReference: 'GOV-STAGE-4E-TEST-01',
          expectedManifestHash: isoDry.body.manifestHash,
        })
        .expect(201);

      expect(applyRes.body.appliedCount).toBe(isoDry.body.summary.eligibleCount);
      expect(applyRes.body.skippedDuplicates).toBe(0);

      // Re-run dry-run -> 0 eligible historical postings remaining!
      const afterDry = await request(isoApp.getHttpServer())
        .get('/api/v1/reconciliation/historical-dry-run')
        .set('Authorization', `Bearer ${isoFinanceToken}`)
        .expect(200);
      expect(afterDry.body.summary.eligibleCount).toBe(0);

      // Re-run apply with updated empty manifest hash -> strictly idempotent (appliedCount: 0)
      const secondApply = await request(isoApp.getHttpServer())
        .post('/api/v1/reconciliation/historical-apply')
        .set('Authorization', `Bearer ${isoSuperToken}`)
        .send({
          approved: true,
          approvalReference: 'GOV-STAGE-4E-RECHECK-02',
          expectedManifestHash: afterDry.body.manifestHash,
        })
        .expect(201);
      expect(secondApply.body.appliedCount).toBe(0);

      // Full ledger reconciliation audit on isolated reconstructed DB -> ZERO gaps!
      const auditAfter = await request(isoApp.getHttpServer())
        .get('/api/v1/reconciliation/ledger-audit')
        .set('Authorization', `Bearer ${isoFinanceToken}`)
        .expect(200);
      expect(auditAfter.body.summary.journalsBalanced).toBe(true);
      expect(auditAfter.body.summary.accountClassificationValid).toBe(true);
      expect(auditAfter.body.summary.financialAccountBalancesSynchronized).toBe(true);
      expect(auditAfter.body.summary.byStatus.MISSING_JOURNAL ?? 0).toBe(0);

      const migAudit = await isoPrisma.auditLog.findFirst({
        where: { action: 'HISTORICAL_JOURNAL_RECONSTRUCTION_APPLIED' },
      });
      expect(migAudit).not.toBeNull();
    });

    it('verifies savings adjustment lineage, partial adjustment debit, unsupported loan reversal rejection & pending collections breakdown', async () => {
      if (!isoApp) throw new Error('isoApp not initialized');

      const shgRes = await request(isoApp.getHttpServer())
        .post('/api/v1/shgs')
        .set('Authorization', `Bearer ${isoFoToken}`)
        .send({
          name: `P4E Reversal SHG ${uniq}`,
          groupCode: `SHG-4E-${uniq}`,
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

      const memRes = await request(isoApp.getHttpServer())
        .post('/api/v1/members')
        .set('Authorization', `Bearer ${isoFoToken}`)
        .send({
          shgId,
          fullName: `P4E Member ${uniq}`,
          guardianName: 'Guardian',
          phone: `9333${String(Math.floor(100000 + Math.random() * 899999))}`,
          dateOfBirth: '1991-09-09',
          designation: 'MEMBER',
          consentAccepted: true,
        })
        .expect(201);
      const memId = memRes.body.id as number;

      // 1. Deposit ₹400 CASH -> Partial debit adjustment ₹150 -> Net ₹250
      const depRes = await request(isoApp.getHttpServer())
        .post('/api/v1/savings/collections')
        .set('Authorization', `Bearer ${isoFinanceToken}`)
        .send({
          shgId,
          memberId: memId,
          amount: '400.00',
          paymentMethod: 'CASH',
          transactionReference: `SAV-4E-CASH-${uniq}`,
          collectionDate: '2026-12-04',
          idempotencyKey: `IDEM-4E-DEP-${uniq}`,
        })
        .expect(201);

      await request(isoApp.getHttpServer())
        .post('/api/v1/savings/adjustments')
        .set('Authorization', `Bearer ${isoFinanceToken}`)
        .send({
          originalTransactionId: depRes.body.transaction.id,
          adjustmentType: 'CORRECTION_DEBIT',
          amount: '150.00',
          reason: 'Partial deposit correction on CASH collection',
          idempotencyKey: `IDEM-4E-PDEBIT-${uniq}`,
        })
        .expect(201);

      // 2. Credit adjustment ₹100 on CASH deposit -> followed by compensating CORRECTION_DEBIT targeting that ADJTX-* entry (must trace CASH -> 1001-CASH!)
      const cashBeforeAdjRev = Number(
        (await isoPrisma.financialAccount.findUniqueOrThrow({ where: { code: '1001-CASH' } })).balance.toString(),
      );

      const creditAdj = await request(isoApp.getHttpServer())
        .post('/api/v1/savings/adjustments')
        .set('Authorization', `Bearer ${isoFinanceToken}`)
        .send({
          originalTransactionId: depRes.body.transaction.id,
          adjustmentType: 'CORRECTION_CREDIT',
          amount: '100.00',
          reason: 'Mis-applied bonus credit to be offset',
          idempotencyKey: `IDEM-4E-CRD-${uniq}`,
        })
        .expect(201);

      const compDebit = await request(isoApp.getHttpServer())
        .post('/api/v1/savings/adjustments')
        .set('Authorization', `Bearer ${isoFinanceToken}`)
        .send({
          originalTransactionId: creditAdj.body.ledgerEntry.id,
          adjustmentType: 'CORRECTION_DEBIT',
          amount: '100.00',
          reason: 'Compensating reversal of prior adjustment entry',
          idempotencyKey: `IDEM-4E-ADJ-REV-${uniq}`,
        })
        .expect(201);

      const compJe = await isoPrisma.journalEntry.findFirstOrThrow({
        where: { referenceType: 'FINANCIAL_ADJUSTMENT', referenceId: compDebit.body.adjustment.id },
        include: { lines: { include: { financialAccount: true } } },
      });
      expect(compJe.lines.some((l) => l.financialAccount.code === '1001-CASH' && Number(l.credit.toString()) === 100)).toBe(true);
      const cashAfterAdjRev = Number(
        (await isoPrisma.financialAccount.findUniqueOrThrow({ where: { code: '1001-CASH' } })).balance.toString(),
      );
      expect(cashAfterAdjRev).toBe(cashBeforeAdjRev);

      // Reversing a CORRECTION_CREDIT via type='REVERSAL' is blocked cleanly (400)
      await request(isoApp.getHttpServer())
        .post('/api/v1/savings/adjustments')
        .set('Authorization', `Bearer ${isoFinanceToken}`)
        .send({
          originalTransactionId: creditAdj.body.ledgerEntry.id,
          adjustmentType: 'REVERSAL',
          amount: '100.00',
          reason: 'Attempt REVERSAL on adjustment record instead of DEPOSIT',
          idempotencyKey: `IDEM-4E-BADREV-${uniq}`,
        })
        .expect(400);

      // 3. Pending electronic UPI deposit + Reports/Audit breakdown distinguishes pending vs confirmed vs available
      await request(isoApp.getHttpServer())
        .post('/api/v1/savings/collections')
        .set('Authorization', `Bearer ${isoFinanceToken}`)
        .send({
          shgId,
          memberId: memId,
          amount: '200.00',
          paymentMethod: 'UPI',
          transactionReference: `SAV-4E-PEND-${uniq}`,
          collectionDate: '2026-12-04',
          idempotencyKey: `IDEM-4E-PEND-${uniq}`,
        })
        .expect(201);

      const shgAudit = await request(isoApp.getHttpServer())
        .get(`/api/v1/reconciliation/ledger-audit?shgId=${shgId}`)
        .set('Authorization', `Bearer ${isoFinanceToken}`)
        .expect(200);
      expect(shgAudit.body.collectionsBreakdown.pendingCollections.count).toBe(1);
      expect(shgAudit.body.collectionsBreakdown.pendingCollections.amount).toBe('200.00');
      expect(shgAudit.body.collectionsBreakdown.confirmedCollections.amount).toBe('400.00');
      expect(shgAudit.body.collectionsBreakdown.availableFunds).toBe('250.00');

      const reportSummary = await request(isoApp.getHttpServer())
        .get('/api/v1/reports/summary')
        .set('Authorization', `Bearer ${isoSuperToken}`)
        .expect(200);
      expect(reportSummary.body.kpis.collectionsBreakdown).toBeDefined();
      expect(Number(reportSummary.body.kpis.collectionsBreakdown.pendingCollections)).toBeGreaterThanOrEqual(200);

      // 4. Unsupported loan reversal routes remain strictly absent (404) without guessed accounting behavior
      await request(isoApp.getHttpServer())
        .post('/api/v1/loans/1/disburse/reverse')
        .set('Authorization', `Bearer ${isoSuperToken}`)
        .send({ reason: 'Unsupported reversal check' })
        .expect(404);
      await request(isoApp.getHttpServer())
        .post('/api/v1/loans/repayments/1/reverse')
        .set('Authorization', `Bearer ${isoSuperToken}`)
        .send({ reason: 'Unsupported repayment reversal check' })
        .expect(404);
    });
  });
});
