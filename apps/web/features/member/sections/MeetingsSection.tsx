'use client';

import React from 'react';
import { useMeetings } from '@/hooks';
import { formatDateShort } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';
import type { MemberDashboardPayload } from '@/services';

export function MeetingsSection({ data }: { data: MemberDashboardPayload }) {
  const meetingsQuery = useMeetings(data.shg?.id, Boolean(data.shg?.id));

  return (
    <div className="space-y-5">
      <PageHeader
        title="SHG Meetings, Attendance & Resolutions"
        description="Calendar, minutes, group resolutions, and member voting records."
      />
      {meetingsQuery.isLoading ? (
        <LoadingState />
      ) : (
        <div className="space-y-3">
          {(meetingsQuery.data || []).map((m) => (
            <Card key={m.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>{m.title}</CardTitle>
                    <CardDescription>
                      <span className="font-mono">{m.meetingCode}</span> •{' '}
                      {formatDateShort(m.scheduledAt)} • {m.venue}
                    </CardDescription>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              </CardHeader>
              <CardContent className="text-[13px] text-ink-secondary">
                <p className="whitespace-pre-line">{m.agenda}</p>
                <div className="mt-3 flex flex-wrap gap-4 font-mono text-[11px] text-ink-muted">
                  <span>Attendance: {m._count?.attendance ?? 0}</span>
                  <span>Resolutions: {m._count?.resolutions ?? 0}</span>
                  <span>Action items: {m._count?.actionItems ?? 0}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
