'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardList, MapPin, RefreshCw, WifiOff } from 'lucide-react';
import { useFieldDashboard, useOfflineFieldQueue } from '@/hooks';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/ui/stat-card';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';
import { AssignedShgs } from './AssignedShgs';
import { OfflineQueuePanel } from './OfflineQueuePanel';
import { VisitLoggerCard } from './VisitLoggerCard';
import { SyncConflictQueue } from './SyncConflictQueue';

export function FieldWorkspace() {
  const [simulateOffline, setSimulateOffline] = useState(false);
  const dashQuery = useFieldDashboard();
  const { queue, pendingEntries, enqueueEntry, clearSynced, syncMutation } =
    useOfflineFieldQueue();

  if (dashQuery.isLoading) return <LoadingState />;
  if (dashQuery.isError) {
    return (
      <ErrorState
        message={(dashQuery.error as Error).message}
        onRetry={() => dashQuery.refetch()}
      />
    );
  }

  const officer = dashQuery.data?.officers?.[0];
  const assignments = officer?.assignments || [];
  const visits = officer?.visits || [];
  const tasks = officer?.tasks || [];
  const openConflicts = dashQuery.data?.openConflicts || [];

  return (
    <div id="overview" className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={`Field Officer Workspace${officer ? ` — ${officer.user?.fullName}` : ''}`}
        description={`Employee Code: ${officer?.employeeCode || 'DEMO-FO'} • ${officer?.district?.name || ''} / ${officer?.mandal?.name || ''}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              className="min-h-[44px] rounded-xl"
              variant={simulateOffline ? 'destructive' : 'outline'}
              onClick={() => setSimulateOffline((v) => !v)}
            >
              <WifiOff className="h-3.5 w-3.5" />
              {simulateOffline ? 'Offline Mode Active (Simulated)' : 'Simulate Offline Mode'}
            </Button>
            <Button
              size="sm"
              className="min-h-[44px] rounded-xl"
              disabled={pendingEntries.length === 0 || simulateOffline}
              loading={syncMutation.isPending}
              onClick={() => syncMutation.mutate(pendingEntries)}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync Pending ({pendingEntries.length})
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Assigned SHGs" value={assignments.length} icon={MapPin} tone="emerald" />
        <StatCard title="Field Visits Logged" value={visits.length} icon={ClipboardList} tone="sky" />
        <StatCard
          title="Pending Follow-up Tasks"
          value={tasks.filter((t) => t.status === 'PENDING').length}
          icon={CheckCircle2}
          tone="navy"
        />
        <StatCard
          title="Pending Sync / Conflicts"
          value={`${pendingEntries.length} / ${openConflicts.length}`}
          subtitle="Never bank-confirmed prior to verification"
          icon={AlertTriangle}
          tone={openConflicts.length > 0 ? 'rose' : 'amber'}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <OfflineQueuePanel
          assignments={assignments}
          queue={queue}
          onEnqueueCollection={(payload) => enqueueEntry('SAVINGS_COLLECTION', payload)}
          onClearSynced={clearSynced}
        />

        <VisitLoggerCard
          assignments={assignments}
          visits={visits}
          simulateOffline={simulateOffline}
          onEnqueueOfflineVisit={(payload) => enqueueEntry('FIELD_VISIT', payload)}
        />
      </div>

      <SyncConflictQueue conflicts={openConflicts} />

      <AssignedShgs assignments={assignments} tasks={tasks} />
    </div>
  );
}
