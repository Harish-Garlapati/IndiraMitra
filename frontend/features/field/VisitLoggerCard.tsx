'use client';

import React, { useState } from 'react';
import { formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import { useLogFieldVisit, useToast } from '@/hooks';
import type { FieldOfficerProfile } from '@/services';

export function VisitLoggerCard({
  assignments,
  visits,
  simulateOffline,
  onEnqueueOfflineVisit,
}: {
  assignments: NonNullable<FieldOfficerProfile['assignments']>;
  visits: NonNullable<FieldOfficerProfile['visits']>;
  simulateOffline: boolean;
  onEnqueueOfflineVisit: (payload: { shgId: number; purpose: string; notes: string }) => void;
}) {
  const { pushToast } = useToast();
  const visitMut = useLogFieldVisit();
  const [visitShgId, setVisitShgId] = useState('1');
  const [visitPurpose, setVisitPurpose] = useState('Monthly passbook & attendance check');
  const [visitNotes, setVisitNotes] = useState('');

  const handleLogVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (simulateOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      onEnqueueOfflineVisit({
        shgId: Number(visitShgId),
        purpose: visitPurpose,
        notes: visitNotes,
      });
      pushToast({
        tone: 'info',
        title: 'Offline Visit Queued',
        description: 'Recorded locally with device timestamp.',
      });
      setVisitNotes('');
    } else {
      visitMut.mutate(
        {
          shgId: Number(visitShgId),
          visitDate: new Date().toISOString().slice(0, 10),
          purpose: visitPurpose,
          checklist: { cashBookVerified: true, passbooksUpdated: true, quorumMet: true },
          notes: visitNotes,
          status: 'COMPLETED',
        },
        {
          onSuccess: () => setVisitNotes(''),
        },
      );
    }
  };

  return (
    <Card id="visits">
      <CardHeader>
        <CardTitle>Log Field Visit &amp; SHG Checklist</CardTitle>
        <CardDescription>Submits online directly or queues locally when offline.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={handleLogVisit} className="space-y-4">
          <div>
            <Label required>SHG Visited</Label>
            <Select value={visitShgId} onChange={(e) => setVisitShgId(e.target.value)}>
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
            <Label required>Visit Purpose</Label>
            <Input value={visitPurpose} onChange={(e) => setVisitPurpose(e.target.value)} required />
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
          {visits.slice(0, 4).map((v) => (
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
  );
}
