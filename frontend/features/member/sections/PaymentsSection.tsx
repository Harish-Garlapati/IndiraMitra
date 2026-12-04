'use client';

import React from 'react';
import { CreditCard } from 'lucide-react';
import { useI18n, useOnlineStatus, usePayments, useRecordPayment } from '@/hooks';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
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
  const { lang } = useI18n();
  const online = useOnlineStatus();
  const { member, shg } = data;
  const paymentsQuery = usePayments();
  const paymentMut = useRecordPayment();

  const items = paymentsQuery.data || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
            {lang === 'te' ? 'చెల్లింపులు & రిఫరెన్సులు' : 'Payments & Reference History'}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            {lang === 'te'
              ? 'యూపీఐ / బ్యాంక్ రిఫరెన్సులు ధృవీకరణ అయ్యే వరకు పెండింగ్‌లో ఉంటాయి.'
              : 'User-entered UPI / Bank references remain Pending Confirmation until verified by provider reconciliation.'}
          </p>
        </div>

        {shg?.id && member.id && online && (
          <RecordPaymentModal
            shgId={shg.id}
            memberId={member.id}
            onSubmit={(b) => paymentMut.mutate(b)}
            loading={paymentMut.isPending}
          />
        )}
      </div>

      {paymentsQuery.isLoading ? (
        <LoadingState />
      ) : paymentsQuery.isError ? (
        <ErrorState
          message={(paymentsQuery.error as Error)?.message || 'Failed to load payments'}
          onRetry={() => paymentsQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No payments recorded"
          description="Submitted UPI or bank transfer references appear here."
        />
      ) : (
        <>
          {/* Mobile Payment Cards */}
          <div className="space-y-2.5 md:hidden">
            {items.map((p) => (
              <Card key={p.id} className="rounded-2xl shadow-xs">
                <CardContent className="space-y-2.5 p-4 text-[13px]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <CreditCard className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink-primary">
                          {p.purposeType} • {p.paymentMethod}
                        </p>
                        <p className="truncate font-mono text-[11px] text-ink-muted">
                          {p.paymentNumber} • {formatDateShort(p.createdAt)}
                        </p>
                      </div>
                    </div>
                    <p className="shrink-0 font-mono text-[15px] font-bold text-ink-primary tabular-nums">
                      {formatCurrencyINR(p.amount)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2">
                    <span className="truncate font-mono text-[11px] text-ink-muted">
                      Ref: {p.paymentReference}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge status={p.paymentStatus} />
                      <StatusBadge status={p.verificationStatus} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block">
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
                  {items.map((p) => (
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
          </div>
        </>
      )}
    </div>
  );
}
