'use client';

import React from 'react';
import { useOrganizations } from '@/hooks';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';

export function AdminOrganizationsView() {
  const { data, isLoading, isError, error, refetch } = useOrganizations();

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Federation & Organizational Units"
        description="Registered SHG federation hierarchy and organizational mapping."
      />
      {(data || []).map((org) => (
        <Card key={org.id}>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>{org.name}</CardTitle>
                <CardDescription>
                  {org.code} • {org.orgType} • {org._count?.shgs || 0} linked SHGs
                </CardDescription>
              </div>
              <StatusBadge status="DEMO" label={org.isOfficial ? 'Official' : 'Independent Prototype'} />
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(org.units || []).map((u) => (
              <div key={u.id} className="rounded-lg border border-line bg-surface-subtle p-3.5 text-[13px]">
                <p className="font-semibold text-ink-primary">{u.name}</p>
                <p className="mt-1 font-mono text-[11px] text-ink-muted">
                  {u.code} • {u.unitLevel}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
