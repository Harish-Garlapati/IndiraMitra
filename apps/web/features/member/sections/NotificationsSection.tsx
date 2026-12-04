'use client';

import React from 'react';
import { useI18n } from '@/hooks';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import type { MemberDashboardPayload } from '@/services';

export function NotificationsSection({ data }: { data: MemberDashboardPayload }) {
  const { lang } = useI18n();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications & Reminders"
        description="EMI due reminders, savings schedules, meeting notices, and grievance updates."
      />
      <div className="space-y-2.5">
        {data.notifications.map((n) => (
          <Card key={n.id}>
            <CardContent className="p-4 text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink-primary">
                  {lang === 'te' && n.titleTe ? n.titleTe : n.title}
                </span>
                <StatusBadge
                  status={n.isRead ? 'CLOSED' : 'PENDING'}
                  label={n.isRead ? 'Read' : 'Unread'}
                />
              </div>
              <p className="mt-1 text-ink-secondary">{n.message}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
