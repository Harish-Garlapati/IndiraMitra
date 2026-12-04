'use client';

import React from 'react';
import { useShgDetail } from '@/hooks';
import { Card, CardContent } from '@/components/ui/card';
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
import type { MemberDashboardPayload } from '@/services';

export function ShgSection({ data }: { data: MemberDashboardPayload }) {
  const { shg } = data;
  const shgDetailQuery = useShgDetail(shg?.id);

  return (
    <div className="space-y-5">
      <PageHeader
        title={shg?.name || 'My SHG'}
        description={`Group Code: ${shg?.groupCode} • ${shg?.classification} • ${shg?.village?.name || shg?.ulb?.name}, ${shg?.mandal?.name}, ${shg?.district?.name}`}
        badge={shg ? <StatusBadge status={shg.verificationStatus} /> : undefined}
      />

      <section className="space-y-3">
        <h2 className="section-title">SHG Office Bearers</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {(shg?.leadership || []).map((l, idx) => (
            <Card key={idx}>
              <CardContent className="p-4">
                <StatusBadge status="ACTIVE" label={l.designation} />
                <p className="mt-2.5 text-[15px] font-semibold text-ink-primary">
                  {l.member.fullName}
                </p>
                <p className="mt-0.5 font-mono text-[12px] text-ink-muted">
                  {l.member.systemMemberCode}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="section-title">Member Roster (Privacy-Protected)</h2>
        {shgDetailQuery.isLoading ? (
          <LoadingState />
        ) : (
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Member Code</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead>Group Role</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(shgDetailQuery.data?.memberships || []).map((ms) => (
                  <TableRow key={ms.id}>
                    <TableCell className="font-mono text-[12px] text-ink-secondary">
                      {ms.member.systemMemberCode}
                    </TableCell>
                    <TableCell className="font-semibold text-ink-primary">
                      {ms.member.fullName}
                    </TableCell>
                    <TableCell>{ms.roleInGroup}</TableCell>
                    <TableCell>
                      <StatusBadge status={ms.member.verificationStatus} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </section>
    </div>
  );
}
