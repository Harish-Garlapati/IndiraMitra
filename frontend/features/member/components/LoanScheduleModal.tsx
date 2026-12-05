'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { useI18n, useLoanSchedule } from '@/hooks';
import { cn, formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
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

type ScheduleFilter = 'ALL' | 'UPCOMING' | 'OVERDUE' | 'PAID';

export function LoanScheduleModal({ loanId, loanNumber }: { loanId: number; loanNumber: string }) {
  const { lang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<ScheduleFilter>('ALL');
  const { data, isLoading } = useLoanSchedule(loanId, open);

  const installments = data?.schedule?.installments || [];
  const filtered = useMemo(() => {
    switch (tab) {
      case 'UPCOMING':
        return installments.filter((i) => i.status === 'PENDING' || i.status === 'PARTIAL');
      case 'OVERDUE':
        return installments.filter((i) => i.status === 'OVERDUE');
      case 'PAID':
        return installments.filter((i) => i.status === 'PAID');
      default:
        return installments;
    }
  }, [installments, tab]);

  const paidCount = installments.filter((i) => i.status === 'PAID').length;
  const overdueCount = installments.filter((i) => i.status === 'OVERDUE').length;
  const upcomingCount = installments.filter(
    (i) => i.status === 'PENDING' || i.status === 'PARTIAL',
  ).length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="min-h-[44px] rounded-xl px-3.5">
          {t('member.emiSchedule', 'EMI Schedule & History')}
        </Button>
      </DialogTrigger>
      <DialogContent
        title={`${t('member.emiSchedule')} — ${loanNumber}`}
        className="max-w-2xl"
      >
        {isLoading ? (
          <LoadingState />
        ) : (
          <div className="space-y-4">
            {/* Schedule Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'ALL', label: lang === 'te' ? 'అన్నీ' : 'All', count: installments.length },
                  {
                    id: 'UPCOMING',
                    label: lang === 'te' ? 'రాబోయేవి' : 'Upcoming',
                    count: upcomingCount,
                  },
                  {
                    id: 'OVERDUE',
                    label: lang === 'te' ? 'గడువు దాటినవి' : 'Overdue',
                    count: overdueCount,
                  },
                  { id: 'PAID', label: lang === 'te' ? 'చెల్లించినవి' : 'Paid History', count: paidCount },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    'inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-semibold transition-colors',
                    tab === item.id
                      ? 'border-brand-700 bg-brand-700 text-white'
                      : 'border-line bg-surface-subtle text-ink-secondary',
                  )}
                >
                  <span>{item.label}</span>
                  <span>({item.count})</span>
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                title="No installments in this category"
                description="Switch tabs to view remaining upcoming or completed EMIs."
              />
            ) : (
              <>
                {/* Mobile Installment Cards */}
                <div className="space-y-2.5 sm:hidden">
                  {filtered.map((inst) => (
                    <div
                      key={inst.id}
                      className={cn(
                        'rounded-xl border p-3.5 text-[13px]',
                        inst.status === 'OVERDUE'
                          ? 'border-rose-200 bg-rose-50/50'
                          : 'border-line bg-surface-subtle',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-ink-primary">
                          {inst.status === 'PAID' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                          ) : inst.status === 'OVERDUE' ? (
                            <AlertTriangle className="h-4 w-4 text-rose-700" aria-hidden="true" />
                          ) : (
                            <Clock className="h-4 w-4 text-amber-700" aria-hidden="true" />
                          )}
                          EMI #{inst.installmentNumber}
                        </span>
                        <StatusBadge status={inst.status} />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[12px] text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatDateShort(inst.dueDate)}
                        </span>
                        <span className="font-display text-[15px] font-extrabold text-ink-primary tabular-nums">
                          {formatCurrencyINR(inst.totalDue)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-muted">
                        Principal: {formatCurrencyINR(inst.principalDue)} • Interest:{' '}
                        {formatCurrencyINR(inst.interestDue)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden sm:block">
                  <TableContainer>
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead>#</TableHead>
                          <TableHead>Due Date</TableHead>
                          <TableHead align="right">Principal</TableHead>
                          <TableHead align="right">Interest</TableHead>
                          <TableHead align="right">Total Due</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filtered.map((inst) => (
                          <TableRow key={inst.id}>
                            <TableCell className="font-mono text-[12px]">
                              {inst.installmentNumber}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              {formatDateShort(inst.dueDate)}
                            </TableCell>
                            <TableMoneyCell amount={inst.principalDue} />
                            <TableMoneyCell amount={inst.interestDue} />
                            <TableMoneyCell amount={inst.totalDue} />
                            <TableCell>
                              <StatusBadge status={inst.status} />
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
        )}
      </DialogContent>
    </Dialog>
  );
}
