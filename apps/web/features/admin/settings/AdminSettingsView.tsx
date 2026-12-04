'use client';

import React from 'react';
import { Settings } from 'lucide-react';
import { useSettings } from '@/hooks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';

export function AdminSettingsView() {
  const { data, isLoading } = useSettings();
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="System & Governance Settings"
        description="Platform configuration flags and enforced financial/security rules."
      />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-brand-700" /> Active Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-[13px]">
          {(data || []).map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface-subtle p-3.5"
            >
              <div>
                <p className="font-mono text-[12px] font-semibold text-ink-primary">
                  {s.settingKey}
                </p>
                <p className="mt-0.5 text-ink-secondary">{s.settingValue}</p>
              </div>
              <StatusBadge status="ACTIVE" label={s.category} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
