'use client';

import React, { useMemo, useState } from 'react';
import { Banknote, ChevronRight, CreditCard, Landmark, Receipt, ShieldCheck } from 'lucide-react';
import { useI18n, useOnlineStatus, usePayments, useRecordPayment } from '@/hooks';
import { cn, formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ErrorState, LoadingState } from '@/components/ui/states';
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
import type { MemberDashboardPayload, PaymentRecordItem } from '@/services';
import { RecordPaymentModal } from '../components/RecordPaymentModal';
import { decimalToPaise, paiseToRupeesString } from '../lib/member-metrics';
import { EmptyLedgerIllustration } from '../components/SakhiIllustrations';

type PaymentStatusFilter = 'ALL' | 'PENDING' | 'CONFIRMED';

export function PaymentsSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const { member, shg } = data;
  const paymentsQuery = usePayments();
  const paymentMut = useRecordPayment();
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>('ALL');
  const [selectedPayment, setSelectedPayment] = useState<PaymentRecordItem | null>(null);

  const items = useMemo(() => paymentsQuery.data || [], [paymentsQuery.data]);

  const categoryTotals = useMemo(() => {
    let savingsPaise = 0n;
    let savingsLastDate: string | null = null;
    let loanPaise = 0n;
    let loanCount = 0;
    let otherPaise = 0n;
    let otherCount = 0;

    for (const p of items) {
      const amt = decimalToPaise(p.amount);
      if (p.purposeType === 'SAVINGS') {
        savingsPaise += amt;
        if (!savingsLastDate || p.createdAt > savingsLastDate) savingsLastDate = p.createdAt;
      } else if (p.purposeType === 'LOAN_REPAYMENT') {
        loanPaise += amt;
        loanCount += 1;
      } else {
        otherPaise += amt;
        otherCount += 1;
      }
    }
    return { savingsPaise, savingsLastDate, loanPaise, loanCount, otherPaise, otherCount };
  }, [items]);

  const filteredItems = useMemo(() => {
    if (statusFilter === 'PENDING') {
      return items.filter(
        (p) =>
          p.paymentStatus === 'PENDING' ||
          p.paymentStatus === 'RECORDED_PENDING_CONFIRMATION' ||
          p.verificationStatus === 'PENDING',
      );
    }
    if (statusFilter === 'CONFIRMED') {
      return items.filter(
        (p) =>
          p.paymentStatus === 'CONFIRMED' ||
          p.paymentStatus === 'COMPLETED' ||
          p.verificationStatus === 'VERIFIED',
      );
    }
    return items;
  }, [items, statusFilter]);

  const formatPurpose = (purpose: string) => {
    if (purpose === 'LOAN_REPAYMENT') {
      return lang === 'te' ? 'రుణ వాయిదా చెల్లింపు' : 'Loan Repayment';
    }
    if (purpose === 'SAVINGS') {
      return lang === 'te' ? 'పొదుపు చెల్లింపు' : 'Savings Contribution';
    }
    return lang === 'te' ? 'ఇతర చెల్లింపు' : purpose.replace(/_/g, ' ');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="font-display text-[19px] font-extrabold leading-tight tracking-tight text-ink-primary sm:text-[23px]">
            {t('member.paymentsTitle', 'Payments & Reference History')}
          </h1>
          <p className="mt-0.5 text-[12px] leading-snug text-ink-secondary">
            {lang === 'te'
              ? 'యూపీఐ / బ్యాంక్ రిఫరెన్సులు ధృవీకరణ అయ్యే వరకు పెండింగ్‌లో ఉంటాయి.'
              : 'User-entered UPI / Bank references remain Pending Confirmation until reconciled.'}
          </p>
        </div>

        {shg?.id && member.id && online && (
          <div className="shrink-0">
            <RecordPaymentModal
              shgId={shg.id}
              memberId={member.id}
              onSubmit={(b) => paymentMut.mutate(b)}
              loading={paymentMut.isPending}
            />
          </div>
        )}
      </div>

      {/* Categorized Payment Summary Cards (Board 1 Screen 7) */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="rounded-2xl shadow-xs">
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Banknote className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-ink-primary">
                  {lang === 'te' ? 'పొదుపు చెల్లింపు' : 'Savings Contribution'}
                </p>
                <p className="text-[11px] text-ink-muted">
                  {categoryTotals.savingsLastDate
                    ? `${lang === 'te' ? 'చివరి:' : 'Last:'} ${formatDateShort(categoryTotals.savingsLastDate)}`
                    : lang === 'te'
                      ? 'ఎంట్రీలు లేవు'
                      : 'No savings refs'}
                </p>
              </div>
            </div>
            <p className="font-display text-[16px] font-extrabold text-ink-primary tabular-nums">
              {formatCurrencyINR(paiseToRupeesString(categoryTotals.savingsPaise))}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-xs">
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-saffron-50 text-saffron-700">
                <Landmark className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-ink-primary">
                  {lang === 'te' ? 'రుణ చెల్లింపు' : 'Loan Repayment'}
                </p>
                <p className="text-[11px] text-ink-muted">
                  {categoryTotals.loanCount}{' '}
                  {lang === 'te' ? 'చెల్లింపులు' : 'repayment record(s)'}
                </p>
              </div>
            </div>
            <p className="font-display text-[16px] font-extrabold text-ink-primary tabular-nums">
              {formatCurrencyINR(paiseToRupeesString(categoryTotals.loanPaise))}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-xs">
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Receipt className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-ink-primary">
                  {lang === 'te' ? 'ఇతర చెల్లింపులు' : 'Other Payments'}
                </p>
                <p className="text-[11px] text-ink-muted">
                  {categoryTotals.otherCount > 0
                    ? `${categoryTotals.otherCount} record(s)`
                    : lang === 'te'
                      ? 'రుసుములు మొదలైనవి'
                      : 'Fees, penalties, etc.'}
                </p>
              </div>
            </div>
            <p className="font-display text-[16px] font-extrabold text-ink-primary tabular-nums">
              {formatCurrencyINR(paiseToRupeesString(categoryTotals.otherPaise))}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Status Filter Pills (>= 44px touch height) */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Payment filters">
        {(
          [
            { id: 'ALL', label: lang === 'te' ? 'అన్నీ' : `All (${items.length})` },
            { id: 'PENDING', label: lang === 'te' ? 'పెండింగ్' : 'Pending Verification' },
            { id: 'CONFIRMED', label: lang === 'te' ? 'ధృవీకరించినవి' : 'Confirmed' },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setStatusFilter(pill.id)}
            className={cn(
              'min-h-[44px] rounded-full border px-4 text-[12.5px] font-semibold transition-colors',
              statusFilter === pill.id
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-line bg-surface text-ink-secondary hover:bg-surface-subtle',
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {paymentsQuery.isLoading ? (
        <LoadingState />
      ) : paymentsQuery.isError ? (
        <ErrorState
          isOffline={!online}
          message={(paymentsQuery.error as Error)?.message || 'Failed to load payments'}
          onRetry={() => void paymentsQuery.refetch()}
        />
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-4 py-10 text-center">
          <EmptyLedgerIllustration />
          <p className="mt-3 text-[14px] font-semibold text-ink-primary">
            {lang === 'te' ? 'చెల్లింపులు లేవు' : 'No payments recorded'}
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            {lang === 'te'
              ? 'నమోదు చేసిన యూపీఐ లేదా బ్యాంక్ రిఫరెన్సులు ఇక్కడ కనిపిస్తాయి.'
              : 'Submitted UPI or bank transfer references appear here.'}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Payment Cards */}
          <div className="space-y-2.5 md:hidden">
            {filteredItems.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPayment(p)}
                className="w-full rounded-2xl border border-line bg-surface p-4 text-left shadow-xs transition-all hover:border-brand-300 active:scale-[0.99]"
              >
                <div className="space-y-2.5 text-[13px]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <CreditCard className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-[14px] font-bold text-ink-primary">
                          {formatPurpose(p.purposeType)} • {p.paymentMethod}
                        </p>
                        <p className="truncate font-mono text-[11px] text-ink-muted">
                          {p.paymentNumber} • {formatDateShort(p.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <p className="font-display text-[16px] font-extrabold text-ink-primary tabular-nums">
                        {formatCurrencyINR(p.amount)}
                      </p>
                      <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    </div>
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
                </div>
              </button>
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
                  {filteredItems.map((p) => (
                    <TableRow
                      key={p.id}
                      onClick={() => setSelectedPayment(p)}
                      className="cursor-pointer"
                    >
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

      {/* Payment Reference Receipt Modal */}
      <Dialog open={Boolean(selectedPayment)} onOpenChange={(o) => !o && setSelectedPayment(null)}>
        <DialogContent
          title={lang === 'te' ? 'చెల్లింపు రసీదు వివరాలు' : 'Payment Reference Details'}
          description={selectedPayment?.paymentNumber}
          className="max-w-md"
        >
          {selectedPayment && (
            <div className="space-y-4 text-[13px]">
              <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                  {selectedPayment.purposeType} • {selectedPayment.paymentMethod}
                </p>
                <p className="mt-1 font-display text-[28px] font-extrabold text-brand-700 tabular-nums">
                  {formatCurrencyINR(selectedPayment.amount)}
                </p>
                <div className="mt-2 flex justify-center gap-1.5">
                  <StatusBadge status={selectedPayment.paymentStatus} />
                  <StatusBadge status={selectedPayment.verificationStatus} />
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-line bg-surface-subtle p-3.5">
                <div className="flex justify-between gap-3">
                  <span className="text-ink-muted">{lang === 'te' ? 'తేదీ' : 'Date'}</span>
                  <span className="font-medium text-ink-primary">
                    {formatDateShort(selectedPayment.createdAt)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-ink-muted">
                    {lang === 'te' ? 'రిఫరెన్స్ / UTR' : 'Reference / UTR'}
                  </span>
                  <span className="font-mono text-ink-primary">
                    {selectedPayment.paymentReference}
                  </span>
                </div>
              </div>

              <p className="flex items-start gap-2 rounded-xl border border-line bg-surface p-3 text-[11.5px] text-ink-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <span>
                  {lang === 'te'
                    ? 'ఆన్‌లైన్ మరియు యూపీఐ చెల్లింపు రిఫరెన్సులు రీకన్సిలియేషన్ ధృవీకరణ తర్వాత మాత్రమే ఆమోదించబడతాయి.'
                    : 'Online payments and manual UPI references are settled only after reconciliation confirmation.'}
                </span>
              </p>

              <Button
                type="button"
                variant="outline"
                className="min-h-[44px] w-full rounded-full"
                onClick={() => setSelectedPayment(null)}
              >
                {t('common.close', 'Close')}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
