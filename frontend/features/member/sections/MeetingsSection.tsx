'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck2,
  MapPin,
  Users,
  Vote,
} from 'lucide-react';
import { useI18n, useMeetingDetail, useMeetings, useOnlineStatus } from '@/hooks';
import { cn, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ErrorState, LoadingState } from '@/components/ui/states';
import type { MeetingItem, MemberDashboardPayload } from '@/services';
import {
  EmptyLedgerIllustration,
  MeetingCircleIllustration,
} from '../components/SakhiIllustrations';

type MeetingTab = 'UPCOMING' | 'PAST';

function formatMeetingTime(isoDate: string): string {
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function downloadIcsEvent(m: MeetingItem) {
  const start = new Date(m.scheduledAt);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const toIcsStamp = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//IndiraMitra//SHG Member App//EN',
    'BEGIN:VEVENT',
    `UID:${m.meetingCode}@indiramitra.local`,
    `DTSTAMP:${toIcsStamp(new Date())}`,
    `DTSTART:${toIcsStamp(start)}`,
    `DTEND:${toIcsStamp(end)}`,
    `SUMMARY:${m.title.replace(/\n/g, ' ')}`,
    `LOCATION:${m.venue.replace(/\n/g, ' ')}`,
    `DESCRIPTION:${m.agenda.replace(/\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${m.meetingCode}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export function MeetingsSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const meetingsQuery = useMeetings(data.shg?.id, Boolean(data.shg?.id));
  const [tab, setTab] = useState<MeetingTab>('UPCOMING');
  const [hasChosenTab, setHasChosenTab] = useState(false);
  const [selectedMeetingId, setSelectedMeetingId] = useState<number | null>(null);

  const detailQuery = useMeetingDetail(selectedMeetingId, Boolean(selectedMeetingId));
  const meetings = useMemo(() => meetingsQuery.data || [], [meetingsQuery.data]);

  const { upcoming, past } = useMemo(() => {
    const up: MeetingItem[] = [];
    const pa: MeetingItem[] = [];
    for (const m of meetings) {
      if (m.status === 'SCHEDULED') {
        up.push(m);
      } else {
        pa.push(m);
      }
    }
    up.sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
    pa.sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
    return { upcoming: up, past: pa };
  }, [meetings]);

  useEffect(() => {
    if (!hasChosenTab && upcoming.length === 0 && past.length > 0) {
      setTab('PAST');
    }
  }, [hasChosenTab, upcoming.length, past.length]);

  const activeList = tab === 'UPCOMING' ? upcoming : past;
  const spotlight = upcoming[0] || meetings[0] || null;
  const detail = detailQuery.data;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
          {t('member.meetingsTitle', 'SHG Meetings, Attendance & Resolutions')}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-ink-muted">
          {lang === 'te'
            ? 'సమావేశ క్యాలెండర్, హాజరు మరియు సమూహ తీర్మానాల వివరాలు.'
            : 'Calendar, minutes, group resolutions, and member voting records.'}
        </p>
      </div>

      {/* Upcoming | Past Segmented Pill Switch (>= 44px) */}
      <div
        role="tablist"
        aria-label="Meeting schedule tabs"
        className="grid grid-cols-2 rounded-full border border-line bg-surface p-1 shadow-2xs sm:max-w-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'UPCOMING'}
          onClick={() => {
            setHasChosenTab(true);
            setTab('UPCOMING');
          }}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'UPCOMING' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
          )}
        >
          {lang === 'te' ? `రాబోయేవి (${upcoming.length})` : `Upcoming (${upcoming.length})`}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'PAST'}
          onClick={() => {
            setHasChosenTab(true);
            setTab('PAST');
          }}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'PAST' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
          )}
        >
          {lang === 'te' ? `పూర్తయినవి (${past.length})` : `Past (${past.length})`}
        </button>
      </div>

      {meetingsQuery.isLoading ? (
        <LoadingState />
      ) : meetingsQuery.isError ? (
        <ErrorState
          isOffline={!online}
          message={(meetingsQuery.error as Error)?.message || 'Failed to load meetings'}
          onRetry={() => void meetingsQuery.refetch()}
        />
      ) : meetings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-4 py-10 text-center">
          <EmptyLedgerIllustration />
          <p className="mt-3 text-[14px] font-semibold text-ink-primary">No meetings scheduled</p>
          <p className="mt-1 text-[13px] text-ink-muted">
            Upcoming and past SHG meetings will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Highlighted Next Meeting Card matching 20-meetings.png (Board 1 Bot-2 & Board 3 Bot-7) */}
          {tab === 'UPCOMING' && spotlight && spotlight.status === 'SCHEDULED' && (
            <Card className="overflow-hidden rounded-2xl border-saffron-200 bg-surface shadow-card">
              <div className="border-b border-saffron-100 bg-saffron-50/40 p-2.5 pb-0">
                <MeetingCircleIllustration className="h-[108px] rounded-t-xl" />
              </div>
              <CardContent className="space-y-3.5 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-saffron-100 px-2.5 py-0.5 text-[11px] font-bold text-saffron-700">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {lang === 'te' ? 'తదుపరి సమావేశం' : 'Next Meeting'}
                    </span>
                    <h2 className="mt-2 font-display text-[17px] font-extrabold text-ink-primary">
                      {spotlight.title}
                    </h2>
                    <p className="mt-0.5 font-mono text-[12.5px] font-semibold text-brand-800">
                      {formatDateShort(spotlight.scheduledAt)} •{' '}
                      {formatMeetingTime(spotlight.scheduledAt)}
                    </p>
                  </div>
                  <StatusBadge status={spotlight.status} />
                </div>

                <div className="flex items-center gap-2 text-[13px] text-ink-secondary">
                  <MapPin className="h-4 w-4 shrink-0 text-saffron-600" aria-hidden="true" />
                  <span>{spotlight.venue}</span>
                </div>

                <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-3 text-[13px] text-ink-secondary">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    {lang === 'te' ? 'సమావేశ అజెండా' : 'Meeting Agenda'}
                  </p>
                  <p className="whitespace-pre-line">{spotlight.agenda}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-[44px] flex-1 rounded-full border-brand-200 bg-brand-50/70 text-brand-700 hover:bg-brand-100"
                    onClick={() => downloadIcsEvent(spotlight)}
                  >
                    <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                    {lang === 'te' ? 'క్యాలెండర్' : 'Add to Calendar'}
                  </Button>
                  <Button
                    type="button"
                    className="min-h-[44px] flex-1 rounded-full bg-brand-700 hover:bg-brand-600"
                    onClick={() => setSelectedMeetingId(spotlight.id)}
                  >
                    {lang === 'te' ? 'వివరాలు చూడండి' : 'View Details'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Meeting List */}
          {activeList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-4 py-8 text-center">
              <EmptyLedgerIllustration />
              <p className="mt-2 text-[14px] font-semibold text-ink-primary">
                {tab === 'UPCOMING'
                  ? lang === 'te'
                    ? 'రాబోయే సమావేశాలు లేవు'
                    : 'No upcoming scheduled meetings'
                  : lang === 'te'
                    ? 'పూర్తయిన సమావేశాలు లేవు'
                    : 'No past meetings recorded yet'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeList.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMeetingId(m.id)}
                  className="w-full rounded-2xl border border-line bg-surface p-4 text-left shadow-xs transition-all hover:border-brand-300 active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                        <p className="truncate text-[15px] font-bold text-ink-primary">{m.title}</p>
                      </div>
                      <p className="mt-1 font-mono text-[12px] text-ink-muted">
                        {m.meetingCode} • {formatDateShort(m.scheduledAt)} • {m.venue}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <StatusBadge status={m.status} />
                      <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[13px] text-ink-secondary">{m.agenda}</p>
                  <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px] text-ink-muted">
                    <span>Attendance: {m._count?.attendance ?? 0}</span>
                    <span>Resolutions: {m._count?.resolutions ?? 0}</span>
                    <span>Action items: {m._count?.actionItems ?? 0}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Meeting Details, Attendance, Minutes & Resolutions Sheet */}
      <Dialog
        open={Boolean(selectedMeetingId)}
        onOpenChange={(open) => !open && setSelectedMeetingId(null)}
      >
        <DialogContent
          title={detail?.title || 'Meeting Record & Minutes'}
          description={
            detail
              ? `${detail.meetingCode} • ${formatDateShort(detail.scheduledAt)} • ${detail.venue}`
              : undefined
          }
          className="max-w-xl"
        >
          {detailQuery.isLoading ? (
            <LoadingState />
          ) : detail ? (
            <div className="space-y-4 text-[13px]">
              <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Agenda
                </p>
                <p className="mt-1 whitespace-pre-line text-ink-primary">{detail.agenda}</p>
              </div>

              {/* Minutes */}
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink-primary">
                  <FileCheck2 className="h-4 w-4 text-brand-700" aria-hidden="true" />
                  Official Minutes ({detail.minutes?.length || 0})
                </p>
                {!detail.minutes || detail.minutes.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line p-3 text-[12px] text-ink-muted">
                    No recorded minutes available for this meeting yet.
                  </p>
                ) : (
                  detail.minutes.map((min) => (
                    <div
                      key={min.id}
                      className="rounded-xl border border-brand-200/70 bg-brand-50/50 p-3 text-ink-secondary"
                    >
                      {min.summary}
                    </div>
                  ))
                )}
              </div>

              {/* Resolutions & Vote Tallies */}
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink-primary">
                  <Vote className="h-4 w-4 text-brand-700" aria-hidden="true" />
                  Resolutions & Voting ({detail.resolutions?.length || 0})
                </p>
                {!detail.resolutions || detail.resolutions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line p-3 text-[12px] text-ink-muted">
                    No group resolutions passed in this meeting yet.
                  </p>
                ) : (
                  detail.resolutions.map((res) => {
                    const votesFor = (res.votes || []).filter((v) => v.vote === 'FOR').length;
                    const votesAgainst = (res.votes || []).filter(
                      (v) => v.vote === 'AGAINST',
                    ).length;
                    const abstained = (res.votes || []).filter((v) => v.vote === 'ABSTAIN').length;
                    return (
                      <div
                        key={res.id}
                        className="space-y-1.5 rounded-xl border border-line bg-surface p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold text-ink-muted">
                            {res.resolutionNumber}
                          </span>
                          <StatusBadge status={res.status} />
                        </div>
                        <p className="font-semibold text-ink-primary">{res.subject}</p>
                        <p className="text-ink-secondary">{res.decisionText}</p>
                        {(res.votes || []).length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px]">
                            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-800">
                              For: {votesFor}
                            </span>
                            <span className="rounded-md bg-rose-50 px-2 py-0.5 text-rose-800">
                              Against: {votesAgainst}
                            </span>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                              Abstain: {abstained}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Attendance Roll */}
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink-primary">
                  <Users className="h-4 w-4 text-brand-700" aria-hidden="true" />
                  Attendance Record ({detail.attendance?.length || 0})
                </p>
                {!detail.attendance || detail.attendance.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line p-3 text-[12px] text-ink-muted">
                    Attendance roll has not been marked yet.
                  </p>
                ) : (
                  <div className="grid max-h-44 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                    {detail.attendance.map((att) => {
                      const isSelf = att.memberId === data.member.id;
                      return (
                        <div
                          key={att.id}
                          className={cn(
                            'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[12px]',
                            isSelf
                              ? 'border-brand-300 bg-brand-50/70'
                              : 'border-line bg-surface-subtle',
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink-primary">
                              {att.member?.fullName || `Member #${att.memberId}`}
                              {isSelf ? ' (You)' : ''}
                            </p>
                            <p className="font-mono text-[10.5px] text-ink-muted">
                              {att.member?.systemMemberCode || ''}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-brand-800">
                            {att.status === 'PRESENT' ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                            ) : (
                              <Clock className="h-3.5 w-3.5 text-amber-700" />
                            )}
                            {att.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                className="min-h-[44px] w-full rounded-full"
                onClick={() => setSelectedMeetingId(null)}
              >
                {t('common.close', 'Close')}
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
