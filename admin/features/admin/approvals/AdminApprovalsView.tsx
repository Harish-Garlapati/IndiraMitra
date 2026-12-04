'use client';

import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useActApproval, useApprovals, useAuth } from '@/hooks';
import { formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/ui/page-header';
import { ConfirmDialog } from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/data-table';

export function AdminApprovalsView() {
  const { hasPermission } = useAuth();
  const [rejectId, setRejectId] = useState<number | null>(null);
  const { data, isLoading } = useApprovals();
  const actMut = useActApproval();

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Maker-Checker Approvals Queue"
        description="Strict segregation enforced server-side: makers cannot approve their own restricted submissions."
      />
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Workflow</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Maker</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Status</TableHead>
              <TableHead align="right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data || []).map((req) => (
              <TableRow key={req.id}>
                <TableCell className="font-semibold text-ink-primary">
                  {req.workflow?.name}
                </TableCell>
                <TableCell>
                  <span className="font-mono text-[12px]">
                    {req.entityType} #{req.entityId}
                  </span>
                </TableCell>
                <TableCell>
                  <p>{req.maker?.fullName}</p>
                  <p className="font-mono text-[11px] text-ink-muted">{req.maker?.username}</p>
                </TableCell>
                <TableCell className="text-ink-secondary">
                  {formatDateShort(req.createdAt)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={req.status} />
                </TableCell>
                <TableCell align="right">
                  {hasPermission('approval:act') && req.status === 'PENDING' ? (
                    <div className="inline-flex gap-1.5">
                      <Button
                        size="sm"
                        variant="success"
                        loading={actMut.isPending}
                        onClick={() =>
                          actMut.mutate({
                            id: req.id,
                            action: 'APPROVE',
                            reason: 'Checker action: APPROVE',
                          })
                        }
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setRejectId(req.id)}
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </Button>
                    </div>
                  ) : (
                    <span className="text-[12px] text-ink-muted">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <ConfirmDialog
        open={Boolean(rejectId)}
        onOpenChange={(open) => !open && setRejectId(null)}
        title="Reject Approval Request"
        description="Confirming rejection updates the underlying entity and writes a permanent checker audit record."
        confirmLabel="Reject Request"
        onConfirm={() => {
          if (rejectId) {
            actMut.mutate({
              id: rejectId,
              action: 'REJECT',
              reason: 'Checker action: REJECT',
            });
          }
        }}
      />
    </div>
  );
}
