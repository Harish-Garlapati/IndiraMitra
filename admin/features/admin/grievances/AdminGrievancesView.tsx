'use client';

import React from 'react';
import { MessageSquareWarning } from 'lucide-react';
import { useAuth, useGrievances, useUpdateGrievanceStatus } from '@/hooks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';

export function AdminGrievancesView() {
  const { hasPermission } = useAuth();
  const { data, isLoading } = useGrievances();
  const statusMut = useUpdateGrievanceStatus();

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Grievance Management Desk"
        description="Ticket triage, officer assignment, escalation, and complete resolution history."
      />
      <div className="space-y-3">
        {(data || []).map((g) => (
          <Card key={g.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <MessageSquareWarning className="h-4 w-4 text-amber-700" />
                  <span className="font-mono text-[13px]">{g.ticketNumber}</span>
                  <span>— {g.subject}</span>
                </CardTitle>
                <div className="flex gap-1.5">
                  <StatusBadge status={g.priority} />
                  <StatusBadge status={g.status} />
                </div>
              </div>
              <CardDescription>
                {g.category.replace(/_/g, ' ')} • {g.shg?.name || 'General'} •{' '}
                {g.member?.fullName || ''}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px]">
              <p className="text-ink-secondary">{g.description}</p>
              {hasPermission('grievance:resolve') && !['RESOLVED', 'CLOSED'].includes(g.status) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    loading={statusMut.isPending}
                    onClick={() =>
                      statusMut.mutate({
                        id: g.id,
                        payload: { status: 'IN_PROGRESS', remarks: 'Taken up for inquiry' },
                      })
                    }
                  >
                    Mark In Progress
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={statusMut.isPending}
                    onClick={() =>
                      statusMut.mutate({
                        id: g.id,
                        payload: { status: 'ESCALATED', remarks: 'Escalated to District Admin' },
                      })
                    }
                  >
                    Escalate
                  </Button>
                  <Button
                    size="sm"
                    variant="success"
                    loading={statusMut.isPending}
                    onClick={() =>
                      statusMut.mutate({
                        id: g.id,
                        payload: {
                          status: 'RESOLVED',
                          remarks: 'Resolved and communicated to member',
                        },
                      })
                    }
                  >
                    Resolve Ticket
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
