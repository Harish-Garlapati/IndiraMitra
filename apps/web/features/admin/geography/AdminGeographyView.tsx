'use client';

import React from 'react';
import { MapPin } from 'lucide-react';
import { useAuth, useCreateDistrict, useGeographyTree } from '@/hooks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';
import { AddDistrictModal } from './AddDistrictModal';

export function AdminGeographyView() {
  const { hasPermission } = useAuth();
  const { data, isLoading, isError, error, refetch } = useGeographyTree();
  const addDistrictMut = useCreateDistrict();

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Geographical Hierarchy"
        description="State → District → Mandal → Panchayat / Village & Urban Local Bodies."
        actions={
          hasPermission('geography:manage') && (
            <AddDistrictModal
              stateId={data?.states?.[0]?.id || 1}
              onSubmit={(b) => addDistrictMut.mutate(b)}
              loading={addDistrictMut.isPending}
            />
          )
        }
      />

      {(data?.states || []).map((st) => (
        <Card key={st.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {st.name} <span className="font-mono text-[12px] text-ink-muted">({st.code})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(st.districts || []).map((dist) => (
              <div key={dist.id} className="rounded-xl border border-line p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-[15px] font-semibold text-ink-primary">
                    {dist.name}{' '}
                    <span className="font-mono text-[12px] font-normal text-ink-muted">
                      ({dist.code})
                    </span>
                  </h4>
                  <span className="text-[12px] text-ink-muted">
                    {dist.mandals?.length || 0} Mandals • {dist.urbanLocalBodies?.length || 0} ULBs
                  </span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {(dist.mandals || []).map((m) => (
                    <div
                      key={m.id}
                      className="rounded-lg border border-line bg-surface-subtle p-3 text-[13px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ink-primary">{m.name}</span>
                        <StatusBadge status={m.classification} />
                      </div>
                      <p className="mt-1.5 text-[12px] text-ink-secondary">
                        Villages:{' '}
                        {(m.villages || []).map((v) => v.name).join(', ') || 'Urban Ward Structure'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
