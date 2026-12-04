'use client';

import React from 'react';
import { useAuditLogs } from '@/hooks';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/data-table';

export function AdminAuditView() {
  const { data, isLoading } = useAuditLogs(100);
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Immutable Audit Trail"
        description="Restricted to Audit Admin, Finance Admin, and Super Admin. Tracks actor, action, entity, and request correlation ID."
      />
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Timestamp</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Request ID</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data || []).map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-mono text-[12px] text-ink-secondary whitespace-nowrap">
                  {new Date(a.createdAt).toLocaleString()}
                </TableCell>
                <TableCell className="font-semibold text-ink-primary">{a.actorUsername}</TableCell>
                <TableCell>
                  <StatusBadge status="ACTIVE" label={a.action} />
                </TableCell>
                <TableCell className="font-mono text-[12px] text-ink-secondary">
                  {a.entityType} #{a.entityId}
                </TableCell>
                <TableCell className="font-mono text-[11px] text-ink-muted">{a.requestId}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}
