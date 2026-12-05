'use client';

import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useI18n, useMarkAllNotificationsRead, useNotifications, useOnlineStatus } from '@/hooks';
import { cn, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';
import { EmptyLedgerIllustration } from '../components/SakhiIllustrations';

type NotifFilter = 'ALL' | 'UNREAD';

export function NotificationsSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const notifQuery = useNotifications();
  const markAllReadMut = useMarkAllNotificationsRead();
  const [filter, setFilter] = useState<NotifFilter>('ALL');

  const items = useMemo(
    () => notifQuery.data?.items || data.notifications || [],
    [notifQuery.data?.items, data.notifications],
  );
  const unreadCount =
    notifQuery.data?.unreadCount ?? items.filter((n) => !n.isRead).length;

  const filtered = useMemo(
    () => (filter === 'UNREAD' ? items.filter((n) => !n.isRead) : items),
    [items, filter],
  );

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

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Notification filters">
        {(
          [
            { id: 'ALL', label: lang === 'te' ? 'అన్నీ' : `All (${items.length})` },
            { id: 'UNREAD', label: lang === 'te' ? 'చదవనివి' : `Unread (${unreadCount})` },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={cn(
              'min-h-[40px] rounded-full border px-3.5 text-[12.5px] font-semibold transition-colors',
              filter === pill.id
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-line bg-surface text-ink-secondary hover:bg-surface-subtle',
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {notifQuery.isLoading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-4 py-10 text-center">
          <EmptyLedgerIllustration />
          <p className="mt-3 text-[14px] font-semibold text-ink-primary">
            {t('member.notifications', 'No notifications')}
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">You are caught up on all SHG alerts.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n) => (
            <Card
              key={n.id}
              className={`rounded-2xl shadow-xs ${
                n.isRead ? 'border-line' : 'border-brand-200 bg-brand-50/50'
              }`}
            >
              <CardContent className="flex items-start gap-3 p-4 text-[13px]">
                <div
                  className={cn(
                    'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                    n.isRead ? 'bg-surface-muted text-ink-secondary' : 'bg-brand-700 text-white',
                  )}
                >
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
                    {n.category} • {formatDateShort(n.createdAt)}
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
