'use client';

import React from 'react';
import { Calendar } from 'lucide-react';
import { useI18n, useMeetings } from '@/hooks';
import { formatDateShort } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';

export function MeetingsSection({ data }: { data: MemberDashboardPayload }) {
  const { lang } = useI18n();
  const meetingsQuery = useMeetings(data.shg?.id, Boolean(data.shg?.id));
  const meetings = meetingsQuery.data || [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
          {lang === 'te' ? 'సంఘ సమావేశాలు & తీర్మానాలు' : 'SHG Meetings, Attendance & Resolutions'}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-ink-muted">
          {lang === 'te'
            ? 'సమావేశ క్యాలెండర్, హాజరు మరియు సమూహ తీర్మానాల వివరాలు.'
            : 'Calendar, minutes, group resolutions, and member voting records.'}
        </p>
      </div>

      {meetingsQuery.isLoading ? (
        <LoadingState />
      ) : meetingsQuery.isError ? (
        <ErrorState
          message={(meetingsQuery.error as Error)?.message || 'Failed to load meetings'}
          onRetry={() => meetingsQuery.refetch()}
        />
      ) : meetings.length === 0 ? (
        <EmptyState
          title="No meetings scheduled"
          description="Upcoming and past SHG meetings will appear here."
        />
      ) : (
        <div className="space-y-3">
          {meetings.map((m) => (
            <Card key={m.id} className="rounded-2xl shadow-xs">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="flex items-center gap-2 text-[15px]">
                      <Calendar className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                      <span className="truncate">{m.title}</span>
                    </CardTitle>
                    <CardDescription className="mt-1">
                      <span className="font-mono">{m.meetingCode}</span> •{' '}
                      {formatDateShort(m.scheduledAt)} • {m.venue}
                    </CardDescription>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              </CardHeader>
              <CardContent className="text-[13px] text-ink-secondary">
                <p className="whitespace-pre-line">{m.agenda}</p>
                <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px] text-ink-muted">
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
