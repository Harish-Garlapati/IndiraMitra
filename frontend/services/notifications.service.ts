import { apiFetch } from '@/lib/api';
import type { NotificationsResponse } from './types';

export const notificationsService = {
  list: (signal?: AbortSignal) =>
    apiFetch<NotificationsResponse>('/notifications', signal ? { signal } : undefined),

  markRead: (id: number) =>
    apiFetch<{ count: number }>(`/notifications/${id}/read`, { method: 'PATCH' }),

  markAllRead: () => apiFetch<{ count: number }>('/notifications/read-all', { method: 'POST' }),
};
