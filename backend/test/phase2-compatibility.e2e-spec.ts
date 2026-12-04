import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('SakhiSetu Phase 2 API Contract & Module Boundary Compatibility', () => {
  let app: INestApplication;
  let superToken: string;
  let financeToken: string;
  let memberToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();

    const loginAs = async (username: string) => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ username, password: 'SakhiDemo@2026!' })
        .expect(201);
      return res.body.accessToken as string;
    };

    superToken = await loginAs('superadmin');
    financeToken = await loginAs('finance_admin');
    memberToken = await loginAs('member_lakshmi');
  }, 60000);

  afterAll(async () => {
    await app.close();
  });

  it('preserves dedicated AuditModule endpoints and append-only read permissions at /api/v1/audit-logs', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    const res = await request(app.getHttpServer())
      .get('/api/v1/audit-logs?limit=10')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);

    // Append-only contract: write methods must not be exposed on /audit-logs
    await request(app.getHttpServer())
      .delete('/api/v1/audit-logs/1')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(404);
  });

  it('preserves dedicated SettingsModule endpoints at /api/v1/settings', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/settings')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    const getRes = await request(app.getHttpServer())
      .get('/api/v1/settings')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200);
    expect(Array.isArray(getRes.body)).toBe(true);
    expect(getRes.body.some((s: { settingKey: string }) => s.settingKey === 'financial.currency')).toBe(true);
  });

  it('preserves dedicated ReconciliationModule boundary at /api/v1/reconciliation/*', async () => {
    const runsRes = await request(app.getHttpServer())
      .get('/api/v1/reconciliation/runs')
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(200);
    expect(Array.isArray(runsRes.body)).toBe(true);
    expect(runsRes.body.length).toBeGreaterThan(0);

    const excRes = await request(app.getHttpServer())
      .get('/api/v1/reconciliation/exceptions?status=OPEN')
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(200);
    expect(Array.isArray(excRes.body)).toBe(true);
  });

  it('preserves IntegrationsModule endpoints and executes MOCK_SANDBOX adapter dry-run', async () => {
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/integrations')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200);
    expect(Array.isArray(listRes.body)).toBe(true);
    expect(listRes.body.length).toBe(8);

    const syncRes = await request(app.getHttpServer())
      .post('/api/v1/integrations/SERP/sync-sandbox')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(201);
    expect(syncRes.body.status).toBe('COMPLETED');
    expect(syncRes.body.recordsFailed).toBe(0);
  });

  it('preserves extracted domain module endpoints across Users, Geography, Orgs, Reports, Schemes, Businesses, Training, Approvals, Notifications', async () => {
    const [
      usersRes,
      rolesRes,
      geoRes,
      orgRes,
      summaryRes,
      exportRes,
      schemesRes,
      bizRes,
      coursesRes,
      approvalsRes,
      notifsRes,
    ] = await Promise.all([
      request(app.getHttpServer()).get('/api/v1/users').set('Authorization', `Bearer ${superToken}`),
      request(app.getHttpServer()).get('/api/v1/roles').set('Authorization', `Bearer ${superToken}`),
      request(app.getHttpServer()).get('/api/v1/geography/districts').set('Authorization', `Bearer ${superToken}`),
      request(app.getHttpServer()).get('/api/v1/organizations').set('Authorization', `Bearer ${superToken}`),
      request(app.getHttpServer()).get('/api/v1/reports/summary').set('Authorization', `Bearer ${superToken}`),
      request(app.getHttpServer()).get('/api/v1/reports/export?type=shg-performance').set('Authorization', `Bearer ${superToken}`),
      request(app.getHttpServer()).get('/api/v1/schemes').set('Authorization', `Bearer ${superToken}`),
      request(app.getHttpServer()).get('/api/v1/businesses').set('Authorization', `Bearer ${superToken}`),
      request(app.getHttpServer()).get('/api/v1/training/courses').set('Authorization', `Bearer ${superToken}`),
      request(app.getHttpServer()).get('/api/v1/approvals').set('Authorization', `Bearer ${superToken}`),
      request(app.getHttpServer()).get('/api/v1/notifications').set('Authorization', `Bearer ${memberToken}`),
    ]);

    expect(usersRes.status).toBe(200);
    expect(rolesRes.status).toBe(200);
    expect(geoRes.status).toBe(200);
    expect(orgRes.status).toBe(200);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.kpis.totalShgs).toBeGreaterThanOrEqual(15);
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers['content-type']).toContain('text/csv');
    expect(exportRes.headers['content-disposition']).toContain('sakhisetu-shg-performance-demo.csv');
    expect(schemesRes.status).toBe(200);
    expect(bizRes.status).toBe(200);
    expect(coursesRes.status).toBe(200);
    expect(approvalsRes.status).toBe(200);
    expect(notifsRes.status).toBe(200);
  });
});
