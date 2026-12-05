'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useResolveSyncConflict } from '@/hooks';
import type { SyncConflictItem } from '@/services';

export function SyncConflictQueue({ conflicts }: { conflicts: SyncConflictItem[] }) {
  const resolveConflictMut = useResolveSyncConflict();

  return (
    <Card id="conflicts" className="rounded-2xl shadow-card">
      <CardHeader>
        <CardTitle>Offline Synchronization Conflict Queue</CardTitle>
        <CardDescription>
          Duplicate or colliding offline entries require explicit resolution.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {conflicts.length === 0 ? (
          <p className="text-[13px] text-ink-muted">No open sync conflicts.</p>
        ) : (
          conflicts.map((c) => (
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
  );
}
