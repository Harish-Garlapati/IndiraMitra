'use client';

import React from 'react';
import { CheckSquare, MapPin } from 'lucide-react';
import { formatDateShort } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import type { FieldOfficerProfile } from '@/services';

export function AssignedShgs({
  assignments,
  tasks,
}: {
  assignments: NonNullable<FieldOfficerProfile['assignments']>;
  tasks: NonNullable<FieldOfficerProfile['tasks']>;
}) {
  if (assignments.length === 0 && tasks.length === 0) return null;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-brand-700" aria-hidden="true" />
            Assigned SHGs &amp; Villages ({assignments.length})
          </CardTitle>
          <CardDescription>Active field roster clusters under your supervision</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {assignments.length === 0 ? (
            <p className="text-[13px] text-ink-muted">No active SHG assignments.</p>
          ) : (
            assignments.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface-subtle p-3 text-[13px]"
              >
                <span className="font-semibold text-ink-primary">{a.shg?.name}</span>
                <span className="text-[12px] text-ink-muted">{a.village?.name || 'Assigned Village'}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-brand-700" aria-hidden="true" />
            Follow-up Field Tasks ({tasks.length})
          </CardTitle>
          <CardDescription>Pending collections and verification action items</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {tasks.length === 0 ? (
            <p className="text-[13px] text-ink-muted">No scheduled follow-up tasks.</p>
          ) : (
            tasks.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-line p-3 text-[13px]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink-primary">{t.title}</p>
                  <p className="text-[11px] text-ink-muted">Due: {formatDateShort(t.dueDate)}</p>
                </div>
                <StatusBadge status={t.status} />
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
