'use client';

import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useI18n, useMarkAllNotificationsRead, useNotifications, useOnlineStatus } from '@/hooks';
import { formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';

export function NotificationsSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const notifQuery = useNotifications();
  const markAllReadMut = useMarkAllNotificationsRead();

  const items = notifQuery.data?.items || data.notifications || [];
  const unreadCount =
    notifQuery.data?.unreadCount ?? items.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
            {lang === 'te' ? 'సూచనలు & రిమైండర్లు' : 'Notifications & Reminders'}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            {lang === 'te'
              ? 'ఈఎంఐ రిమైండర్లు, పొదుపు షెడ్యూల్ మరియు సంఘ సమావేశ ప్రకటనలు.'
              : 'EMI due reminders, savings schedules, meeting notices, and grievance updates.'}
          </p>
        </div>
        {unreadCount > 0 && online && (
          <Button
            size="sm"
            variant="outline"
            className="min-h-[42px] rounded-xl"
            onClick={() => markAllReadMut.mutate()}
            loading={markAllReadMut.isPending}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            {lang === 'te' ? 'అన్నీ చదివినట్లు గుర్తించు' : 'Mark all read'}
          </Button>
        )}
      </div>

      {notifQuery.isLoading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState
          title={t('member.notifications', 'No notifications')}
          description="You are caught up on all SHG alerts."
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <Card
              key={n.id}
              className={`rounded-2xl shadow-xs ${
                n.isRead ? 'border-line' : 'border-emerald-200 bg-emerald-50/40'
              }`}
            >
              <CardContent className="flex items-start gap-3 p-4 text-[13px]">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink-primary">
                      {lang === 'te' && n.titleTe ? n.titleTe : n.title}
                    </span>
                    <StatusBadge
                      status={n.isRead ? 'CLOSED' : 'PENDING'}
                      label={n.isRead ? 'Read' : 'Unread'}
                    />
                  </div>
                  <p className="mt-1 text-ink-secondary">{n.message}</p>
                  <p className="mt-1 font-mono text-[11px] text-ink-muted">
                    {formatDateShort(n.createdAt)}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
