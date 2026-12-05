import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  apiDownloadText,
  apiFetch,
  buildQuery,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '@/lib/api';
import {
  auditService,
  fieldOperationsService,
  loansService,
  paymentsService,
  reconciliationService,
  reportsService,
  savingsService,
  settingsService,
  shgsService,
} from '@/services';

function createStorageMock() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  };
}

describe('API Client & Typed Domain Services', () => {
  const originalFetch = globalThis.fetch;
  const originalWindow = (globalThis as { window?: unknown }).window;

  beforeEach(() => {
    const sessionStorage = createStorageMock();
    const localStorage = createStorageMock();
    (globalThis as { window?: unknown }).window = { sessionStorage, localStorage };
    setAccessToken(null);
    setRefreshToken(null);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
    vi.restoreAllMocks();
  });

  it('buildQuery omits empty, null, and undefined values cleanly', () => {
    expect(buildQuery({ search: 'lakshmi', page: 2, empty: '', missing: undefined, nil: null })).toBe(
      '?search=lakshmi&page=2',
    );
    expect(buildQuery({ a: undefined, b: null, c: '' })).toBe('');
  });

  it('attaches bearer token and unwraps standard response envelope', async () => {
    setAccessToken('tok-123');
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      expect(headers.Authorization).toBe('Bearer tok-123');
      expect(headers['Content-Type']).toBe('application/json');
      return new Response(
        JSON.stringify({ items: [], meta: { total: 0, page: 1, limit: 20, totalPages: 1 } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await shgsService.list({ districtId: 1, search: 'mahila' });
    expect(result.meta.total).toBe(0);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/shgs?districtId=1&search=mahila'),
      expect.objectContaining({ headers: expect.any(Object) }),
    );
  });

  it('throws ApiError with backend message on non-OK response', async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ message: 'Forbidden geography scope' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;

    await expect(apiFetch('/audit-logs')).rejects.toThrowError(ApiError);
    await expect(apiFetch('/audit-logs')).rejects.toMatchObject({
      status: 403,
      message: 'Forbidden geography scope',
    });
  });

  it('deduplicates concurrent 401 token refreshes into a single /auth/refresh call', async () => {
    setAccessToken('expired-token');
    setRefreshToken('refresh-token-v1');

    let refreshCount = 0;
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/auth/refresh')) {
        refreshCount += 1;
        await new Promise((r) => setTimeout(r, 15));
        return new Response(
          JSON.stringify({ accessToken: 'fresh-token', refreshToken: 'refresh-token-v2' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      const authHeader = (init?.headers as Record<string, string>)?.Authorization;
      if (authHeader === 'Bearer expired-token') {
        return new Response(JSON.stringify({ message: 'Token expired' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: true, url }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const [r1, r2] = await Promise.all([
      apiFetch<{ ok: boolean }>('/loans'),
      apiFetch<{ ok: boolean }>('/payments'),
    ]);

    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(refreshCount).toBe(1);
    expect(getAccessToken()).toBe('fresh-token');
    expect(getRefreshToken()).toBe('refresh-token-v2');
  });

  it('routes domain services to their expected API endpoints and methods', async () => {
    const calls: { url: string; method: string }[] = [];
    globalThis.fetch = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, method: init?.method || 'GET' });
      return new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as unknown as typeof fetch;

    await savingsService.getShgLedger(5);
    await loansService.approveApplication(9, { decision: 'APPROVED', sanctionedAmount: '25000.00' });
    await paymentsService.list('PENDING');
    await reconciliationService.run({ periodStart: '2026-01-01', periodEnd: '2026-01-31' });
    await fieldOperationsService.syncOfflineEvents([]);
    await auditService.listLogs({ limit: 50 });
    await settingsService.updateSetting('session.timeoutMinutes', '30');

    expect(calls[0]).toMatchObject({ method: 'GET' });
    expect(calls[0].url).toMatch(/\/savings\/ledger\/5$/);
    expect(calls[1]).toMatchObject({ method: 'POST' });
    expect(calls[1].url).toMatch(/\/loans\/applications\/9\/approve$/);
    expect(calls[2].url).toMatch(/\/payments\?status=PENDING$/);
    expect(calls[3]).toMatchObject({ method: 'POST' });
    expect(calls[3].url).toMatch(/\/reconciliation\/runs$/);
    expect(calls[4]).toMatchObject({ method: 'POST' });
    expect(calls[4].url).toMatch(/\/field-operations\/sync$/);
    expect(calls[5].url).toMatch(/\/audit-logs\?limit=50$/);
    expect(calls[6]).toMatchObject({ method: 'PATCH' });
    expect(calls[6].url).toMatch(/\/settings$/);
  });

  it('downloads plain text CSV reports via apiDownloadText', async () => {
    setAccessToken('tok-csv');
    globalThis.fetch = vi.fn(async () => new Response('id,name\n1,Lakshmi SHG\n', { status: 200 })) as unknown as typeof fetch;

    const csv = await reportsService.exportCsv('shg-performance');
    expect(csv).toContain('Lakshmi SHG');

    const direct = await apiDownloadText('/reports/export?type=loan-portfolio');
    expect(direct).toContain('id,name');
  });

  it('classifies network connection failures cleanly as SERVER_UNREACHABLE', async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;

    await expect(apiFetch('/auth/login', { method: 'POST', body: '{}' })).rejects.toMatchObject({
      status: 0,
      code: 'SERVER_UNREACHABLE',
      message: expect.stringContaining('Unable to reach IndiraMitra API'),
    });
  });

  it('classifies offline browser state immediately as OFFLINE before network fetch', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    try {
      await expect(apiFetch('/auth/login', { method: 'POST', body: '{}' })).rejects.toMatchObject({
        status: 0,
        code: 'OFFLINE',
      });
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
