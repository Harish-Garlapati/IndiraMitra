'use client';

import React from 'react';
import { usePayments, useRecordPayment } from '@/hooks';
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
import type { MemberDashboardPayload } from '@/services';
import { RecordPaymentModal } from '../components/RecordPaymentModal';

export function PaymentsSection({ data }: { data: MemberDashboardPayload }) {
  const { member, shg } = data;
  const paymentsQuery = usePayments();
  const paymentMut = useRecordPayment();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments & Reference History"
        description="User-entered UPI / Bank references remain Pending Confirmation until verified by provider reconciliation."
        actions={
          shg?.id &&
          member.id && (
            <RecordPaymentModal
              shgId={shg.id}
              memberId={member.id}
              onSubmit={(b) => paymentMut.mutate(b)}
              loading={paymentMut.isPending}
            />
          )
        }
      />

      {paymentsQuery.isLoading ? (
        <LoadingState />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Payment #</TableHead>
                <TableHead>Purpose</TableHead>
                <TableHead>Method / Reference</TableHead>
                <TableHead align="right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Verification</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(paymentsQuery.data || []).map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-[12px] text-ink-secondary">
                    {p.paymentNumber}
                  </TableCell>
                  <TableCell>{p.purposeType}</TableCell>
                  <TableCell>
                    <span className="font-medium">{p.paymentMethod}</span>
                    <div className="font-mono text-[11px] text-ink-muted">
                      {p.paymentReference}
                    </div>
                  </TableCell>
                  <TableMoneyCell amount={p.amount} />
                  <TableCell>
                    <StatusBadge status={p.paymentStatus} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={p.verificationStatus} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </div>
  );
}
