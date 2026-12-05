'use client';

import React, { useMemo, useState } from 'react';
import { ChevronRight, MessageSquareWarning, ShieldCheck } from 'lucide-react';
import { useCreateGrievance, useGrievances, useI18n, useOnlineStatus } from '@/hooks';
import { cn, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ErrorState, LoadingState } from '@/components/ui/states';
import type { GrievanceItem, MemberDashboardPayload } from '@/services';
import { GrievanceModal } from '../components/GrievanceModal';
import {
  EmptyLedgerIllustration,
  GrievanceSupportIllustration,
} from '../components/SakhiIllustrations';

type TicketFilter = 'ALL' | 'OPEN' | 'RESOLVED';

export function GrievancesSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const grievancesQuery = useGrievances();
  const grievanceMut = useCreateGrievance();
  const [filter, setFilter] = useState<TicketFilter>('ALL');
  const [selectedTicket, setSelectedTicket] = useState<GrievanceItem | null>(null);

  const items = useMemo(() => grievancesQuery.data || [], [grievancesQuery.data]);
  const filtered = useMemo(() => {
    if (filter === 'OPEN') {
      return items.filter((g) => g.status !== 'RESOLVED' && g.status !== 'CLOSED');
    }
    if (filter === 'RESOLVED') {
      return items.filter((g) => g.status === 'RESOLVED' || g.status === 'CLOSED');
    }
    return items;
  }, [items, filter]);

  return (
    <div className="space-y-4">
      {/* Screen 27: Support Counselor Hero Card matching 27-grievances.png (Board 1 Bot-5) */}
      <Card className="overflow-hidden rounded-2xl border-line bg-surface shadow-card">
        <CardContent className="space-y-3.5 p-5 text-center">
          <GrievanceSupportIllustration />
          <div>
            <h1 className="font-display text-[21px] font-extrabold tracking-tight text-ink-primary">
              {lang === 'te' ? 'ఫిర్యాదు నమోదు చేయండి' : 'Raise a Grievance'}
            </h1>
            <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-ink-secondary">
              {lang === 'te'
                ? 'పొదుపు, ఈఎంఐ లేదా సంఘ సమస్యలను నివేదించి పరిష్కార స్థితిని ట్రాక్ చేయండి.'
                : 'Report an issue, track its resolution status, and review official support updates.'}
            </p>
          </div>

          {online ? (
            <GrievanceModal
              shgId={data.shg?.id}
              memberId={data.member.id}
              onSubmit={(b) => grievanceMut.mutate(b)}
              loading={grievanceMut.isPending}
              triggerClassName="w-full min-h-[48px]"
            />
          ) : (
            <div className="rounded-xl border border-saffron-200 bg-saffron-50/80 px-3.5 py-2.5 text-[12px] font-medium text-saffron-800">
              {lang === 'te'
                ? 'ఆఫ్‌లైన్ మోడ్: కొత్త ఫిర్యాదు నమోదు చేయడానికి ఇంటర్నెట్ కనెక్షన్ అవసరం.'
                : 'Offline mode: viewing cached grievances. Internet is required to file a new grievance.'}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Screen 28: My Grievances & Tracking Filters */}
      <div className="flex items-center justify-between px-0.5">
        <h2 className="font-display text-[16px] font-bold text-ink-primary">
          {lang === 'te' ? 'నా ఫిర్యాదులు' : 'My Grievances'} ({items.length})
        </h2>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Grievance status filters">
        {(
          [
            { id: 'ALL', label: lang === 'te' ? `అన్నీ (${items.length})` : `All (${items.length})` },
            { id: 'OPEN', label: lang === 'te' ? 'తెరిచి ఉన్నవి' : 'Open / Active' },
            { id: 'RESOLVED', label: lang === 'te' ? 'పరిష్కరించినవి' : 'Resolved' },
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

      {grievancesQuery.isLoading ? (
        <LoadingState />
      ) : grievancesQuery.isError ? (
        <ErrorState
          isOffline={!online}
          message={(grievancesQuery.error as Error)?.message || 'Failed to load grievances'}
          onRetry={() => void grievancesQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-4 py-10 text-center">
          <EmptyLedgerIllustration />
          <p className="mt-3 text-[14px] font-semibold text-ink-primary">
            {lang === 'te' ? 'ఫిర్యాదులు ఏవీ లేవు' : 'No grievances submitted'}
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            {lang === 'te'
              ? 'సహాయం అవసరమైనప్పుడు పైనున్న బటన్‌తో టికెట్ నమోదు చేయండి.'
              : 'Use New Grievance above if you need assistance with savings, EMIs, or group updates.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedTicket(g)}
              className="w-full rounded-2xl border border-line bg-surface p-4 text-left shadow-card transition-all hover:border-brand-300 active:scale-[0.99]"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                    <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[11px] font-semibold text-ink-muted">
                      #{g.ticketNumber}
                    </p>
                    <p className="truncate font-display text-[14.5px] font-bold text-ink-primary">
                      {g.subject}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-ink-secondary">
                      {formatDateShort(g.createdAt)} • {g.category.replace(/_/g, ' ')}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <StatusBadge status={g.status} />
                  <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* SCREEN 28: GRIEVANCE TRACKING DETAILS MODAL */}
      <Dialog open={Boolean(selectedTicket)} onOpenChange={(o) => !o && setSelectedTicket(null)}>
        <DialogContent
          title={selectedTicket?.subject || (lang === 'te' ? 'ఫిర్యాదు వివరాలు' : 'Grievance Ticket')}
          description={
            selectedTicket
              ? `#${selectedTicket.ticketNumber} • ${formatDateShort(selectedTicket.createdAt)}`
              : undefined
          }
          className="max-w-md"
        >
          {selectedTicket && (
            <div className="space-y-4 text-[13px]">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface-subtle p-3.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    {lang === 'te' ? 'ప్రస్తుత స్థితి' : 'Ticket Status'}
                  </p>
                  <p className="mt-0.5 font-mono text-[12px] font-semibold text-ink-primary">
                    {selectedTicket.category.replace(/_/g, ' ')}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <StatusBadge status={selectedTicket.priority} />
                  <StatusBadge status={selectedTicket.status} />
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-surface p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  {lang === 'te' ? 'సమస్య వివరణ' : 'Issue Description'}
                </p>
                <p className="mt-1.5 leading-relaxed text-ink-secondary">
                  {selectedTicket.description}
                </p>
              </div>

              <p className="flex items-start gap-2 rounded-xl border border-line bg-brand-50/50 p-3 text-[11.5px] text-ink-secondary">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <span>
                  {lang === 'te'
                    ? 'ఈ టికెట్ మీ సంఘ సమన్వయకర్త మరియు మండల సహాయ బృందం పరిశీలనలో ఉంటుంది.'
                    : 'Ticket assignment and escalation history are auditable by your assigned field coordinator.'}
                </span>
              </p>

              <Button
                type="button"
                variant="outline"
                className="min-h-[44px] w-full rounded-full"
                onClick={() => setSelectedTicket(null)}
              >
                {t('common.close', 'Close')}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
