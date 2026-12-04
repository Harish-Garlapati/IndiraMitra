'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  MapPin,
  Plus,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import {
  clearSyncedOfflineEntries,
  enqueueOfflineEntry,
  listOfflineQueue,
  QueuedOfflineEntry,
  updateOfflineQueueStatus,
} from '@/lib/offline-queue';
import { formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { StatCard } from '@/components/ui/stat-card';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast';

export default function FieldWorkspacePage() {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [queue, setQueue] = useState<QueuedOfflineEntry[]>([]);

  const [visitShgId, setVisitShgId] = useState('1');
  const [visitPurpose, setVisitPurpose] = useState('Monthly passbook & attendance check');
  const [visitNotes, setVisitNotes] = useState('');

  const [collShgId, setCollShgId] = useState('1');
  const [collMemberId, setCollMemberId] = useState('1');
  const [collAmount, setCollAmount] = useState('500.00');
  const [collRef, setCollRef] = useState(() => `OFF-FLD-${Date.now().toString().slice(-6)}`);

  useEffect(() => {
    setQueue(listOfflineQueue());
  }, []);

  const dashQuery = useQuery({
    queryKey: ['field-dashboard'],
    queryFn: () => apiFetch<any>('/field-operations/dashboard'),
  });

  const syncMut = useMutation({
    mutationFn: (events: QueuedOfflineEntry[]) =>
      apiFetch<{ processed: number; results: any[] }>('/field-operations/sync', {
        method: 'POST',
        body: JSON.stringify({
          events: events.map((e) => ({
            clientEventUuid: e.clientEventUuid,
            deviceId: e.deviceId,
            eventType: e.eventType,
            clientCreatedAt: e.clientCreatedAt,
            payload: e.payload,
          })),
        }),
      }),
    onSuccess: (res) => {
      const next = updateOfflineQueueStatus(res.results || []);
      setQueue(next);
      pushToast({
        tone: 'success',
        title: `Synchronized ${res.processed} field entries`,
      });
      qc.invalidateQueries({ queryKey: ['field-dashboard'] });
    },
    onError: (e: Error) =>
      pushToast({ tone: 'error', title: 'Sync failed', description: e.message }),
  });

  const resolveConflictMut = useMutation({
    mutationFn: ({ id, resolutionStatus }: { id: number; resolutionStatus: string }) =>
      apiFetch(`/field-operations/conflicts/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ resolutionStatus }),
      }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Sync conflict resolved' });
      qc.invalidateQueries({ queryKey: ['field-dashboard'] });
    },
  });

  const visitMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch('/field-operations/visits', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Field visit logged' });
      setVisitNotes('');
      qc.invalidateQueries({ queryKey: ['field-dashboard'] });
    },
  });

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
  const pendingLocal = queue.filter((q) => q.status === 'PENDING_SYNC');

  const handleQueueOfflineCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const entry = enqueueOfflineEntry('SAVINGS_COLLECTION', {
      shgId: Number(collShgId),
      memberId: Number(collMemberId),
      amount: collAmount,
      paymentMethod: 'CASH',
      transactionReference: collRef,
      collectionDate: new Date().toISOString().slice(0, 10),
    });
    setQueue(listOfflineQueue());
    setCollRef(`OFF-FLD-${Date.now().toString().slice(-6)}`);
    pushToast({
      tone: 'info',
      title: 'Queued Offline Entry',
      description: `UUID ${entry.clientEventUuid.slice(0, 8)}... marked PENDING SYNC (not bank-confirmed).`,
    });
  };

  const handleLogVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (simulateOffline || !navigator.onLine) {
      enqueueOfflineEntry('FIELD_VISIT', {
        shgId: Number(visitShgId),
        purpose: visitPurpose,
        notes: visitNotes,
      });
      setQueue(listOfflineQueue());
      pushToast({
        tone: 'info',
        title: 'Offline Visit Queued',
        description: 'Recorded locally with device timestamp.',
      });
    } else {
      visitMut.mutate({
        shgId: Number(visitShgId),
        visitDate: new Date().toISOString().slice(0, 10),
        purpose: visitPurpose,
        checklist: { cashBookVerified: true, passbooksUpdated: true, quorumMet: true },
        notes: visitNotes,
        status: 'COMPLETED',
      });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title={`Field Officer Workspace${officer ? ` — ${officer.user?.fullName}` : ''}`}
        description={`Employee Code: ${officer?.employeeCode || 'DEMO-FO'} • ${officer?.district?.name || ''} / ${officer?.mandal?.name || ''}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={simulateOffline ? 'destructive' : 'outline'}
              onClick={() => setSimulateOffline((v) => !v)}
            >
              <WifiOff className="h-3.5 w-3.5" />
              {simulateOffline ? 'Offline Mode Active (Simulated)' : 'Simulate Offline Mode'}
            </Button>
            <Button
              size="sm"
              disabled={pendingLocal.length === 0 || simulateOffline}
              loading={syncMut.isPending}
              onClick={() => syncMut.mutate(pendingLocal)}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync Pending ({pendingLocal.length})
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Assigned SHGs" value={assignments.length} icon={MapPin} tone="emerald" />
        <StatCard title="Field Visits Logged" value={visits.length} icon={ClipboardList} tone="sky" />
        <StatCard
          title="Pending Follow-up Tasks"
          value={tasks.filter((t: any) => t.status === 'PENDING').length}
          icon={CheckCircle2}
          tone="navy"
        />
        <StatCard
          title="Pending Sync / Conflicts"
          value={`${pendingLocal.length} / ${openConflicts.length}`}
          subtitle="Never bank-confirmed prior to verification"
          icon={AlertTriangle}
          tone={openConflicts.length > 0 ? 'rose' : 'amber'}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card id="sync">
          <CardHeader>
            <CardTitle>Offline-Capable Field Collection Entry</CardTitle>
            <CardDescription>
              Entries receive a device-generated UUID &amp; timestamp and enter the Pending Sync queue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleQueueOfflineCollection} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label required>Assigned SHG</Label>
                  <Select value={collShgId} onChange={(e) => setCollShgId(e.target.value)}>
                    {assignments.length > 0 ? (
                      assignments.map((a: any) => (
                        <option key={a.id} value={a.shg?.id}>
                          {a.shg?.name}
                        </option>
                      ))
                    ) : (
                      <option value="1">Sneha Mahila Sangham (Demo)</option>
                    )}
                  </Select>
                </div>
                <div>
                  <Label required>Member ID</Label>
                  <Input
                    value={collMemberId}
                    onChange={(e) => setCollMemberId(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label required>Amount (INR)</Label>
                  <Input
                    value={collAmount}
                    onChange={(e) => setCollAmount(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label required>Collection Reference</Label>
                  <Input value={collRef} onChange={(e) => setCollRef(e.target.value)} required />
                </div>
              </div>
              <Button type="submit" variant="navy" className="w-full">
                <Plus className="h-4 w-4" /> Queue Offline Collection Entry
              </Button>
            </form>

            <div className="mt-5 space-y-2.5 border-t border-line pt-4">
              <div className="flex items-center justify-between text-[13px] font-semibold text-ink-primary">
                <span>Local Device Sync Queue ({queue.length})</span>
                {queue.some((q) => q.status === 'SYNCED') && (
                  <button
                    type="button"
                    onClick={() => setQueue(clearSyncedOfflineEntries())}
                    className="text-[12px] font-medium text-brand-700 hover:underline"
                  >
                    Clear synced
                  </button>
                )}
              </div>
              {queue.length === 0 ? (
                <p className="rounded-lg border border-dashed border-line-strong p-4 text-center text-[12px] text-ink-muted">
                  No local offline entries queued.
                </p>
              ) : (
                queue.slice(0, 6).map((item) => (
                  <div
                    key={item.clientEventUuid}
                    className="rounded-lg border border-line bg-surface-subtle p-3 text-[12px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-medium text-ink-primary">
                        {item.eventType} • {item.clientEventUuid.slice(0, 8)}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1 text-ink-muted">
                      Device: {item.deviceId} • {formatDateShort(item.clientCreatedAt)}
                      {item.errorMessage ? ` • ${item.errorMessage}` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card id="visits">
          <CardHeader>
            <CardTitle>Log Field Visit &amp; SHG Checklist</CardTitle>
            <CardDescription>
              Submits online directly or queues locally when offline.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleLogVisit} className="space-y-4">
              <div>
                <Label required>SHG Visited</Label>
                <Select value={visitShgId} onChange={(e) => setVisitShgId(e.target.value)}>
                  {assignments.length > 0 ? (
                    assignments.map((a: any) => (
                      <option key={a.id} value={a.shg?.id}>
                        {a.shg?.name}
                      </option>
                    ))
                  ) : (
                    <option value="1">Sneha Mahila Sangham (Demo)</option>
                  )}
                </Select>
              </div>
              <div>
                <Label required>Visit Purpose</Label>
                <Input
                  value={visitPurpose}
                  onChange={(e) => setVisitPurpose(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Inspection Notes</Label>
                <Textarea
                  value={visitNotes}
                  onChange={(e) => setVisitNotes(e.target.value)}
                  placeholder="Cash book tally, quorum, member verification notes..."
                />
              </div>
              <Button type="submit" className="w-full" loading={visitMut.isPending}>
                Save Field Visit
              </Button>
            </form>

            <div className="space-y-2 border-t border-line pt-4">
              <p className="text-[13px] font-semibold text-ink-primary">Recent Visits</p>
              {visits.slice(0, 4).map((v: any) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line p-3 text-[12px]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink-primary">{v.shg?.name}</p>
                    <p className="truncate text-ink-muted">
                      {v.purpose} • {formatDateShort(v.visitDate)}
                    </p>
                  </div>
                  <StatusBadge status={v.status} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card id="tasks">
        <CardHeader>
          <CardTitle>Offline Synchronization Conflict Queue</CardTitle>
          <CardDescription>
            Duplicate or colliding offline entries require explicit resolution.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {openConflicts.length === 0 ? (
            <p className="text-[13px] text-ink-muted">No open sync conflicts.</p>
          ) : (
            openConflicts.map((c: any) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50/50 p-3.5 text-[13px]"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-rose-900">{c.conflictReason}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-secondary">
                    Device: {c.offlineSyncEvent?.deviceId} • UUID:{' '}
                    {c.offlineSyncEvent?.clientEventUuid}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    loading={resolveConflictMut.isPending}
                    onClick={() =>
                      resolveConflictMut.mutate({ id: c.id, resolutionStatus: 'KEPT_SERVER' })
                    }
                  >
                    Keep Server Record
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={resolveConflictMut.isPending}
                    onClick={() =>
                      resolveConflictMut.mutate({ id: c.id, resolutionStatus: 'DISMISSED' })
                    }
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
