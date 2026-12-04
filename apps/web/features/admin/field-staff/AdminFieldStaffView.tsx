'use client';

import React from 'react';
import { UserCheck } from 'lucide-react';
import { useFieldDashboard } from '@/hooks';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';

export function AdminFieldStaffView() {
  const { data, isLoading } = useFieldDashboard();
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Field Staff, Assignments & HRMS"
        description="Field officers and Community Resource Persons assigned across districts, villages, and SHGs."
      />
      {(data?.officers || []).map((fo) => (
        <Card key={fo.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-brand-700" />
              {fo.user?.fullName}{' '}
              <span className="font-mono text-[12px] font-normal text-ink-muted">
                ({fo.employeeCode})
              </span>
            </CardTitle>
            <CardDescription>
              {fo.cadre} • {fo.district?.name} / {fo.mandal?.name}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-[13px] text-ink-secondary">
            <p>
              <strong>Assigned SHGs:</strong>{' '}
              {(fo.assignments || []).map((a) => a.shg?.name).join(', ')}
            </p>
            <p>
              Visits Logged: <strong className="text-ink-primary">{fo.visits?.length || 0}</strong> •
              Pending Tasks:{' '}
              <strong className="text-ink-primary">
                {(fo.tasks || []).filter((t) => t.status === 'PENDING').length}
              </strong>
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
