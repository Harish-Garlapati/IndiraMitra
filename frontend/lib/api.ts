const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
const DEFAULT_TIMEOUT_MS = 15_000;

export type ApiErrorCode = 'HTTP_ERROR' | 'OFFLINE' | 'TIMEOUT' | 'SERVER_UNREACHABLE';

export class ApiError extends Error {
  status: number;
  code: ApiErrorCode;
  details?: unknown;
  constructor(
    status: number,
    message: string,
    details?: unknown,
    code: ApiErrorCode = 'HTTP_ERROR',
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let inMemoryAccessToken: string | null = null;
let inflightRefresh: Promise<boolean> | null = null;

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
  if (typeof window !== 'undefined') {
    if (token) window.sessionStorage.setItem('ss_access', token);
    else window.sessionStorage.removeItem('ss_access');
  }
}

export function getAccessToken(): string | null {
  if (inMemoryAccessToken) return inMemoryAccessToken;
  if (typeof window !== 'undefined') {
    inMemoryAccessToken = window.sessionStorage.getItem('ss_access');
  }
  return inMemoryAccessToken;
}

export function setRefreshToken(token: string | null) {
  if (typeof window !== 'undefined') {
    if (token) window.sessionStorage.setItem('ss_refresh', token);
    else window.sessionStorage.removeItem('ss_refresh');
  }
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem('ss_refresh');
}

export function buildQuery(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      sp.set(key, String(value));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

async function performFetch(
  url: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const baseUrl = getApiBaseUrl();
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError(
      0,
      'Network offline. Check your mobile data or Wi-Fi connection and retry.',
      { baseUrl },
      'OFFLINE',
    );
  }

  const controller = new AbortController();
  const callerSignal = options.signal;
  let timedOut = false;

  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (err: unknown) {
    if (timedOut) {
      throw new ApiError(
        0,
        'Server request timed out. Please retry in a few seconds.',
        { baseUrl },
        'TIMEOUT',
      );
    }
    if (callerSignal?.aborted) {
      throw err;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new ApiError(
        0,
        'Network offline. Check your mobile data or Wi-Fi connection and retry.',
        { baseUrl },
        'OFFLINE',
      );
    }
    throw new ApiError(
      0,
      `Unable to reach IndiraMitra API (${baseUrl}). Ensure the backend server is running and try again.`,
      { baseUrl },
      'SERVER_UNREACHABLE',
    );
  } finally {
    clearTimeout(timer);
    if (callerSignal) {
      callerSignal.removeEventListener('abort', onCallerAbort);
    }
  }
}

async function tryRefreshTokens(): Promise<boolean> {
  if (inflightRefresh) return inflightRefresh;

  const rt = getRefreshToken();
  if (!rt) return false;

  inflightRefresh = (async () => {
    try {
      const res = await performFetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { accessToken?: string; refreshToken?: string };
      if (data.accessToken && data.refreshToken) {
        setAccessToken(data.accessToken);
        setRefreshToken(data.refreshToken);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

async function rawAuthorizedFetch(
  path: string,
  options: RequestInit = {},
  retryOn401 = true,
  includeJsonContentType = true,
): Promise<Response> {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    ...(includeJsonContentType ? { 'Content-Type': 'application/json' } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await performFetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && retryOn401 && !path.startsWith('/auth/login')) {
    const refreshed = await tryRefreshTokens();
    if (refreshed) {
      return rawAuthorizedFetch(path, options, false, includeJsonContentType);
    }
  }

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    let payload: Record<string, unknown> | undefined;
    try {
      payload = (await res.json()) as Record<string, unknown>;
      const rawMsg = payload?.message;
      message = Array.isArray(rawMsg) ? rawMsg.join('; ') : String(rawMsg || message);
    } catch {
      // ignore json parse failure
    }
    throw new ApiError(res.status, message, payload, 'HTTP_ERROR');
  }

  return res;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true,
): Promise<T> {
  const res = await rawAuthorizedFetch(path, options, retryOn401, true);
  const text = await res.text();
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

export async function apiDownloadText(path: string): Promise<string> {
  const res = await rawAuthorizedFetch(path, { method: 'GET' }, true, false);
  return res.text();
}

export function getApiBaseUrl(): string {
  if (
    typeof window !== 'undefined' &&
    window.location?.hostname &&
    window.location.hostname !== 'localhost' &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(API_BASE)
  ) {
    return '/api/v1';
  }
  return API_BASE;
}
