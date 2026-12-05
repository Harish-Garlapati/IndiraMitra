'use client';

import React, { useMemo, useState } from 'react';
import { Bell, Calendar, CheckCheck, CheckCircle2, FileText, Landmark } from 'lucide-react';
import { useI18n, useMarkAllNotificationsRead, useNotifications, useOnlineStatus } from '@/hooks';
import { cn, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { ErrorState, LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';
import { EmptyLedgerIllustration } from '../components/SakhiIllustrations';

type NotifFilter = 'ALL' | 'UNREAD';

function getCategoryStyle(category: string) {
  const cat = category.toUpperCase();
  if (cat.includes('MEETING')) {
    return { icon: Calendar, cls: 'bg-saffron-50 text-saffron-600 border-saffron-200/70' };
  }
  if (cat.includes('LOAN') || cat.includes('EMI')) {
    return { icon: Landmark, cls: 'bg-[#eef5fc] text-[#1e5b70] border-[#d3e4f4]' };
  }
  if (cat.includes('SCHEME')) {
    return { icon: FileText, cls: 'bg-brand-100/70 text-brand-700 border-brand-200/70' };
  }
  if (cat.includes('PAYMENT') || cat.includes('SAVINGS')) {
    return { icon: CheckCircle2, cls: 'bg-brand-50 text-brand-700 border-brand-200/70' };
  }
  return { icon: Bell, cls: 'bg-[#f2eee5] text-ink-primary border-line' };
}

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
  const unreadCount = notifQuery.data?.unreadCount ?? items.filter((n) => !n.isRead).length;

  const filtered = useMemo(
    () => (filter === 'UNREAD' ? items.filter((n) => !n.isRead) : items),
    [items, filter],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[20px] font-extrabold tracking-tight text-ink-primary sm:text-[23px]">
            {lang === 'te' ? 'సూచనలు & రిమైండర్లు' : 'Notifications & Reminders'}
          </h1>
          <p className="mt-0.5 text-[12px] text-ink-secondary">
            {lang === 'te'
              ? 'ఈఎంఐ రిమైండర్లు, పొదుపు షెడ్యూల్ మరియు సంఘ సమావేశ ప్రకటనలు.'
              : 'EMI due reminders, savings confirmations, meeting notices, and scheme updates.'}
          </p>
        </div>
        {unreadCount > 0 && online && (
          <Button
            variant="outline"
            className="min-h-[44px] rounded-full"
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
            { id: 'ALL', label: lang === 'te' ? `అన్నీ (${items.length})` : `All (${items.length})` },
            {
              id: 'UNREAD',
              label: lang === 'te' ? `చదవనివి (${unreadCount})` : `Unread (${unreadCount})`,
            },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={cn(
              'min-h-[44px] rounded-full border px-4 text-[12.5px] font-semibold transition-colors',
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
      ) : notifQuery.isError && !notifQuery.data ? (
        <ErrorState
          isOffline={!online}
          message={(notifQuery.error as Error)?.message || 'Failed to load notifications'}
          onRetry={() => void notifQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-4 py-10 text-center">
          <EmptyLedgerIllustration />
          <p className="mt-3 font-display text-[15px] font-bold text-ink-primary">
            {t('member.notifications', 'No notifications')}
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            {lang === 'te'
              ? 'మీ అన్ని సంఘ సూచనలు చూసివేశారు.'
              : 'You are caught up on all SHG alerts.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n) => {
            const cat = getCategoryStyle(n.category);
            const Icon = cat.icon;
            return (
              <Card
                key={n.id}
                className={cn(
                  'rounded-2xl shadow-card',
                  n.isRead ? 'border-line' : 'border-brand-200 bg-brand-50/45',
                )}
              >
                <CardContent className="flex items-start gap-3 p-4 text-[13px]">
                  <div
                    className={cn(
                      'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                      cat.cls,
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display font-bold text-ink-primary">
                        {lang === 'te' && n.titleTe ? n.titleTe : n.title}
                      </span>
                      <StatusBadge
                        status={n.isRead ? 'CLOSED' : 'PENDING'}
                        label={
                          n.isRead
                            ? lang === 'te'
                              ? 'చదివినవి'
                              : 'Read'
                            : lang === 'te'
                              ? 'కొత్తది'
                              : 'Unread'
                        }
                      />
                    </div>
                    <p className="mt-1 leading-relaxed text-ink-secondary">{n.message}</p>
                    <p className="mt-1.5 font-mono text-[11px] text-ink-muted">
                      {n.category.replace(/_/g, ' ')} • {formatDateShort(n.createdAt)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
