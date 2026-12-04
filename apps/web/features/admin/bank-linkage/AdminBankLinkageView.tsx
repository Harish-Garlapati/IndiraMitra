'use client';

import React from 'react';
import { useShgs } from '@/hooks';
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
  TableMoneyCell,
  TableRow,
} from '@/components/ui/data-table';

export function AdminBankLinkageView() {
  const { data, isLoading } = useShgs({ limit: 30 });
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="SHG Bank Linkage Registry"
        description="Corpus savings and active bank-linked credit counts across SHGs."
      />
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>SHG Code</TableHead>
              <TableHead>SHG Name</TableHead>
              <TableHead align="right">Corpus Savings</TableHead>
              <TableHead align="right">Active Loans</TableHead>
              <TableHead>Linkage Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.items || []).map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-mono text-[12px] text-ink-secondary">
                  {s.groupCode}
                </TableCell>
                <TableCell className="font-semibold text-ink-primary">{s.name}</TableCell>
                <TableMoneyCell
                  amount={s.savingsAccounts?.[0]?.currentBalance || 0}
                  tone="positive"
                />
                <TableCell align="right" className="font-mono tabular-nums">
                  {s._count?.loanAccounts || 0}
                </TableCell>
                <TableCell>
                  <StatusBadge status={s.verificationStatus} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}
