'use client';

import React from 'react';
import { Plug, RefreshCw } from 'lucide-react';
import { useAuth, useIntegrations, useSandboxSync } from '@/hooks';
import { formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';

export function AdminIntegrationsView() {
  const { hasPermission } = useAuth();
  const { data, isLoading } = useIntegrations();
  const syncMut = useSandboxSync();

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="External Integration Adapters (Sandbox Mode)"
        description="Extensible connector interfaces for SERP, MEPMA, LokOS, Stree Nidhi, Banks, UPI, SMS & WhatsApp. Official authorization is required prior to live mode."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {(data || []).map((cfg) => (
          <Card key={cfg.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Plug className="h-4 w-4 text-sky-700" /> {cfg.providerName}
                </CardTitle>
                <StatusBadge status={cfg.adapterMode} />
              </div>
              <CardDescription>
                {cfg.providerCode} • Last Sync: {formatDateShort(cfg.lastSyncAt)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px]">
              <p className="text-ink-secondary">{cfg.notes}</p>
              {cfg.jobs?.[0] && (
                <div className="rounded-md border border-line bg-surface-subtle p-2.5 font-mono text-[11px] text-ink-secondary">
                  Last Job: {cfg.jobs[0].jobCode} • Processed: {cfg.jobs[0].recordsProcessed} •
                  Failed: {cfg.jobs[0].recordsFailed}
                </div>
              )}
              {hasPermission('integration:manage') && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => syncMut.mutate(cfg.providerCode)}
                  loading={syncMut.isPending}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Run Sandbox Dry-Run
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
