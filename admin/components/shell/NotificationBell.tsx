'use client';

import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import { useAuth, useI18n, useMarkAllNotificationsRead, useNotifications } from '@/hooks';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export function NotificationBell() {
  const { user } = useAuth();
  const { lang } = useI18n();
  const [notifOpen, setNotifOpen] = useState(false);

  const notifQuery = useNotifications(Boolean(user));
  const markAllReadMut = useMarkAllNotificationsRead();

  const notifs = notifQuery.data?.items || [];
  const unreadCount = notifQuery.data?.unreadCount || 0;

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => setNotifOpen((o) => !o)}
        aria-label="Notifications"
        className="relative"
      >
        <Bell className="h-4 w-4 text-ink-secondary" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-700 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </Button>

      {notifOpen && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-line bg-surface p-3.5 shadow-elevated">
          <div className="mb-2.5 flex items-center justify-between border-b border-line pb-2">
            <span className="text-[13px] font-semibold text-ink-primary">Notifications</span>
            <button
              type="button"
              onClick={() => markAllReadMut.mutate()}
              className="text-[11px] font-medium text-brand-700 hover:underline"
            >
              Mark all read
            </button>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {notifs.length === 0 ? (
              <p className="py-6 text-center text-[12px] text-ink-muted">No notifications</p>
            ) : (
              notifs.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    'rounded-lg border p-2.5 text-[12px]',
                    n.isRead ? 'border-line bg-surface' : 'border-emerald-200 bg-emerald-50/50',
                  )}
                >
                  <p className="font-semibold text-ink-primary">
                    {lang === 'te' && n.titleTe ? n.titleTe : n.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-secondary">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
