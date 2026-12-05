'use client';

import React, { useMemo, useState } from 'react';
import { MessageSquareWarning } from 'lucide-react';
import { useCreateGrievance, useGrievances, useI18n, useOnlineStatus } from '@/hooks';
import { cn, formatDateShort } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { ErrorState, LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';
import { GrievanceModal } from '../components/GrievanceModal';
import { EmptyLedgerIllustration } from '../components/SakhiIllustrations';

type TicketFilter = 'ALL' | 'OPEN' | 'RESOLVED';

export function GrievancesSection({ data }: { data: MemberDashboardPayload }) {
  const { lang } = useI18n();
  const online = useOnlineStatus();
  const grievancesQuery = useGrievances();
  const grievanceMut = useCreateGrievance();
  const [filter, setFilter] = useState<TicketFilter>('ALL');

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
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
            {lang === 'te' ? 'ఫిర్యాదులు & సహాయం' : 'Member Grievances & Support'}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            {lang === 'te'
              ? 'టికెట్ స్థితి మరియు పరిష్కార చరిత్రను ట్రాక్ చేయండి.'
              : 'Track ticket assignments, escalations, and resolution history.'}
          </p>
        </div>

        {online && (
          <GrievanceModal
            shgId={data.shg?.id}
            memberId={data.member.id}
            onSubmit={(b) => grievanceMut.mutate(b)}
            loading={grievanceMut.isPending}
          />
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Grievance status filters">
        {(
          [
            { id: 'ALL', label: lang === 'te' ? 'అన్నీ' : `All (${items.length})` },
            { id: 'OPEN', label: lang === 'te' ? 'తెరిచి ఉన్నవి' : 'Open / Active' },
            { id: 'RESOLVED', label: lang === 'te' ? 'పరిష్కరించినవి' : 'Resolved' },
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

      {grievancesQuery.isLoading ? (
        <LoadingState />
      ) : grievancesQuery.isError ? (
        <ErrorState
          message={(grievancesQuery.error as Error)?.message || 'Failed to load grievances'}
          onRetry={() => grievancesQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-4 py-10 text-center">
          <EmptyLedgerIllustration />
          <p className="mt-3 text-[14px] font-semibold text-ink-primary">No grievances submitted</p>
          <p className="mt-1 text-[13px] text-ink-muted">
            Use Raise Ticket above if you need assistance with savings, EMIs, or group updates.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((g) => (
            <Card key={g.id} className="rounded-2xl shadow-card">
              <CardContent className="space-y-2 p-4 text-[13px]">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                      <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink-primary">{g.subject}</p>
                      <p className="font-mono text-[11px] text-ink-muted">
                        {g.ticketNumber} • {g.category.replace(/_/g, ' ')} •{' '}
                        {formatDateShort(g.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge status={g.priority} />
                    <StatusBadge status={g.status} />
                  </div>
                </div>
                <p className="text-ink-secondary">{g.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
