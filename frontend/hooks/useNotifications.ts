'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsService, type NotificationsResponse } from '@/services';
import { queryKeys } from './query-keys';

export function useNotifications(enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications.all,
    queryFn: ({ signal }) => notificationsService.list(signal),
    staleTime: 15_000,
    enabled,
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: () => notificationsService.markAllRead(),
    // Safe UI-only optimistic update for read receipts (non-financial)
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: queryKeys.notifications.all });
      const prev = qc.getQueryData<NotificationsResponse>(queryKeys.notifications.all);
      if (prev) {
        qc.setQueryData<NotificationsResponse>(queryKeys.notifications.all, {
          items: prev.items.map((n) => ({ ...n, isRead: true })),
          unreadCount: 0,
        });
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        qc.setQueryData(queryKeys.notifications.all, ctx.prev);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}
