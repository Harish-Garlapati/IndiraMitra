'use client';

import React from 'react';
import { useCreateGrievance, useGrievances, useI18n, useOnlineStatus } from '@/hooks';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';
import { GrievanceModal } from '../components/GrievanceModal';

export function GrievancesSection({ data }: { data: MemberDashboardPayload }) {
  const { lang } = useI18n();
  const online = useOnlineStatus();
  const grievancesQuery = useGrievances();
  const grievanceMut = useCreateGrievance();
  const items = grievancesQuery.data || [];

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

      {grievancesQuery.isLoading ? (
        <LoadingState />
      ) : grievancesQuery.isError ? (
        <ErrorState
          message={(grievancesQuery.error as Error)?.message || 'Failed to load grievances'}
          onRetry={() => grievancesQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No grievances submitted"
          description="Use Raise Ticket above if you need assistance."
        />
      ) : (
        <div className="space-y-3">
          {items.map((g) => (
            <Card key={g.id} className="rounded-2xl shadow-xs">
              <CardContent className="p-4 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-ink-primary">
                    {g.ticketNumber} • {g.subject}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge status={g.priority} />
                    <StatusBadge status={g.status} />
                  </div>
                </div>
                <p className="mt-1.5 text-ink-secondary">{g.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
