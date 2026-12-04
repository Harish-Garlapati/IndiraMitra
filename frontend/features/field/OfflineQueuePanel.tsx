'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import type { QueuedOfflineEntry } from '@/lib/offline-queue';
import { formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { useToast } from '@/hooks';
import type { FieldOfficerProfile } from '@/services';

export function OfflineQueuePanel({
  assignments,
  queue,
  onEnqueueCollection,
  onClearSynced,
}: {
  assignments: NonNullable<FieldOfficerProfile['assignments']>;
  queue: QueuedOfflineEntry[];
  onEnqueueCollection: (payload: {
    shgId: number;
    memberId: number;
    amount: string;
    paymentMethod: 'CASH';
    transactionReference: string;
    collectionDate: string;
  }) => QueuedOfflineEntry;
  onClearSynced: () => void;
}) {
  const { pushToast } = useToast();
  const [collShgId, setCollShgId] = useState('1');
  const [collMemberId, setCollMemberId] = useState('1');
  const [collAmount, setCollAmount] = useState('500.00');
  const [collRef, setCollRef] = useState(() => `OFF-FLD-${Date.now().toString().slice(-6)}`);

  const handleQueueOfflineCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const entry = onEnqueueCollection({
      shgId: Number(collShgId),
      memberId: Number(collMemberId),
      amount: collAmount,
      paymentMethod: 'CASH',
      transactionReference: collRef,
      collectionDate: new Date().toISOString().slice(0, 10),
    });
    setCollRef(`OFF-FLD-${Date.now().toString().slice(-6)}`);
    pushToast({
      tone: 'info',
      title: 'Queued Offline Entry',
      description: `UUID ${entry.clientEventUuid.slice(0, 8)}... marked PENDING SYNC (not bank-confirmed).`,
    });
  };

  return (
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
                  assignments.map((a) => (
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
                onClick={onClearSynced}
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
  );
}
