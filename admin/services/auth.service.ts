import type { AuthUserProfile, LanguageCode } from '@contracts/shared-types';
import { apiFetch } from '@/lib/api';
import type { AuthTokenResponse, LoginRequestDto } from './types';

export const authService = {
  login: (payload: LoginRequestDto) =>
    apiFetch<AuthTokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  refresh: (refreshToken: string, deviceInfo?: string) =>
    apiFetch<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken, deviceInfo }),
    }),

  logout: (refreshToken?: string) =>
    apiFetch<{ ok?: boolean }>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    }),

  getMe: () => apiFetch<AuthUserProfile>('/auth/me'),

  updateLanguage: (language: LanguageCode) =>
    apiFetch<{ preferredLanguage: LanguageCode }>('/auth/language', {
      method: 'PATCH',
      body: JSON.stringify({ language }),
    }),
};
