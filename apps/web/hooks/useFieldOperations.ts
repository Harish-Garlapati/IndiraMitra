'use client';

import { useCallback, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  clearSyncedOfflineEntries,
  enqueueOfflineEntry,
  listOfflineQueue,
  updateOfflineQueueStatus,
  type QueuedOfflineEntry,
} from '@/lib/offline-queue';
import { fieldOperationsService, type LogFieldVisitInput } from '@/services';
import { queryKeys } from './query-keys';
import { useAuth } from './useAuth';
import { useToast } from './useToast';

export function useFieldDashboard(enabled = true) {
  return useQuery({
    queryKey: queryKeys.fieldOperations.dashboard(),
    queryFn: () => fieldOperationsService.getDashboard(),
    staleTime: 15_000,
    enabled,
  });
}

export function useOfflineFieldQueue() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const ownerKey = user?.publicId || 'anon';
  const { pushToast } = useToast();
  const [queue, setQueue] = useState<QueuedOfflineEntry[]>([]);

  useEffect(() => {
    setQueue(listOfflineQueue(ownerKey));
  }, [ownerKey]);

  const enqueueEntry = useCallback(
    (
      eventType: QueuedOfflineEntry['eventType'],
      payload: Record<string, unknown>,
    ): QueuedOfflineEntry => {
      const entry = enqueueOfflineEntry(eventType, payload, ownerKey);
      setQueue(listOfflineQueue(ownerKey));
      return entry;
    },
    [ownerKey],
  );

  const clearSynced = useCallback(() => {
    setQueue(clearSyncedOfflineEntries(ownerKey));
  }, [ownerKey]);

  const syncMutation = useMutation({
    mutationFn: (events: QueuedOfflineEntry[]) =>
      fieldOperationsService.syncOfflineEvents(
        events.map((e) => ({
          clientEventUuid: e.clientEventUuid,
          deviceId: e.deviceId,
          eventType: e.eventType,
          clientCreatedAt: e.clientCreatedAt,
          payload: e.payload,
        })),
      ),
    onSuccess: (res) => {
      const next = updateOfflineQueueStatus(res.results || [], ownerKey);
      setQueue(next);
      const syncedCount = (res.results || []).filter(
        (r) => r.status === 'SYNCED' || r.status === 'DUPLICATE_IGNORED',
      ).length;
      const failedCount = (res.results || []).filter((r) => r.status === 'FAILED').length;
      pushToast({
        tone: failedCount > 0 ? 'error' : 'success',
        title: `Synced ${syncedCount} entries${failedCount > 0 ? `, ${failedCount} failed` : ''}`,
      });
      qc.invalidateQueries({ queryKey: queryKeys.fieldOperations.all });
    },
    onError: (e: Error) =>
      pushToast({ tone: 'error', title: 'Sync failed', description: e.message }),
  });

  return {
    queue,
    pendingEntries: queue.filter((q) => q.status === 'PENDING_SYNC'),
    enqueueEntry,
    clearSynced,
    syncMutation,
  };
}

export function useLogFieldVisit() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: LogFieldVisitInput) => fieldOperationsService.logVisit(payload),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Field visit logged' });
      qc.invalidateQueries({ queryKey: queryKeys.fieldOperations.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useResolveSyncConflict() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({
      id,
      resolutionStatus,
    }: {
      id: number;
      resolutionStatus: 'ACCEPTED_CLIENT' | 'KEPT_SERVER' | 'DISMISSED';
    }) => fieldOperationsService.resolveConflict(id, resolutionStatus),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Sync conflict resolved' });
      qc.invalidateQueries({ queryKey: queryKeys.fieldOperations.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}
