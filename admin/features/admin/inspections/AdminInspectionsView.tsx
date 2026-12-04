'use client';

import React from 'react';
import { ClipboardCheck } from 'lucide-react';
import { useFieldDashboard } from '@/hooks';
import { formatDateShort } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';

export function AdminInspectionsView() {
  const { data, isLoading } = useFieldDashboard();
  if (isLoading) return <LoadingState />;
  const inspections = (data?.officers || []).flatMap((o) => o.inspections || []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="SHG Inspections & Quality Audits"
        description="Field inspection audit scores, register checks, and risk classifications."
      />
      {inspections.length === 0 ? (
        <EmptyState
          title="No inspections recorded"
          description="Field inspections will appear here once submitted."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {inspections.map((ins) => (
            <Card key={ins.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4 text-brand-700" /> {ins.shg?.name}
                  </CardTitle>
                  <StatusBadge status={ins.riskLevel} label={`Risk: ${ins.riskLevel}`} />
                </div>
                <CardDescription>
                  {formatDateShort(ins.inspectionDate)} • Score: {ins.score}/100
                </CardDescription>
              </CardHeader>
              <CardContent className="text-[13px] text-ink-secondary">{ins.findings}</CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
