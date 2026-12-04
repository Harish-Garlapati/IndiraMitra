'use client';

import React from 'react';
import { useCreateGrievance, useGrievances } from '@/hooks';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import type { MemberDashboardPayload } from '@/services';
import { GrievanceModal } from '../components/GrievanceModal';

export function GrievancesSection({ data }: { data: MemberDashboardPayload }) {
  const grievancesQuery = useGrievances();
  const grievanceMut = useCreateGrievance();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Member Grievances & Support"
        description="Track ticket assignments, escalations, and resolution history."
        actions={
          <GrievanceModal
            shgId={data.shg?.id}
            memberId={data.member.id}
            onSubmit={(b) => grievanceMut.mutate(b)}
            loading={grievanceMut.isPending}
          />
        }
      />
      <div className="space-y-3">
        {(grievancesQuery.data || []).map((g) => (
          <Card key={g.id}>
            <CardContent className="p-4 text-[13px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-semibold text-ink-primary">
                  {g.ticketNumber} • {g.subject}
                </span>
                <div className="flex gap-1.5">
                  <StatusBadge status={g.priority} />
                  <StatusBadge status={g.status} />
                </div>
              </div>
              <p className="mt-1.5 text-ink-secondary">{g.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
