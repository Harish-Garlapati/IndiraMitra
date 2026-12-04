'use client';

import React from 'react';
import { useLoans } from '@/hooks';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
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

export function AdminEmiView() {
  const { data: loans, isLoading } = useLoans();
  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="EMI Monitoring & Overdue Watch"
        description="Installment-level tracking across all active and overdue loan accounts."
      />
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Loan #</TableHead>
              <TableHead>Member</TableHead>
              <TableHead>Lender</TableHead>
              <TableHead align="right">Out. Principal</TableHead>
              <TableHead align="right">Out. Interest</TableHead>
              <TableHead>Next Installment</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(loans || []).map((l) => {
              const nextInst = l.schedules?.[0]?.installments?.[0];
              return (
                <TableRow key={l.id}>
                  <TableCell className="font-mono text-[12px] text-ink-secondary">
                    {l.loanNumber}
                  </TableCell>
                  <TableCell className="font-semibold">{l.member?.fullName}</TableCell>
                  <TableCell className="text-ink-secondary">{l.lenderName}</TableCell>
                  <TableMoneyCell amount={l.outstandingPrincipal} tone="warning" />
                  <TableMoneyCell amount={l.outstandingInterest} />
                  <TableCell>
                    {nextInst ? (
                      <div className="text-[12px]">
                        <span className="font-mono font-semibold tabular-nums">
                          {formatCurrencyINR(nextInst.totalDue)}
                        </span>{' '}
                        <span className="text-ink-muted">
                          (#{nextInst.installmentNumber} • {formatDateShort(nextInst.dueDate)})
                        </span>
                      </div>
                    ) : (
                      <span className="text-[12px] text-emerald-700 font-medium">
                        No pending EMIs
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={nextInst?.status || l.status} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}
