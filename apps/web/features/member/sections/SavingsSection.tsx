'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Download,
  Lock,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import {
  useAuth,
  useI18n,
  useMemberPassbook,
  useOnlineStatus,
  useRecordSavingsCollection,
} from '@/hooks';
import { cn, formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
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
import type { MemberDashboardPayload, SavingsTransactionItem } from '@/services';
import { RecordSavingsModal } from '../components/RecordSavingsModal';
import { computeSavingsBreakdown, paiseToRupeesString } from '../lib/member-metrics';

type SavingsFilter = 'ALL' | 'DEPOSIT' | 'PENDING' | 'REVERSAL';

export function SavingsSection({ data }: { data: MemberDashboardPayload }) {
  const { hasPermission } = useAuth();
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const { member, shg } = data;
  const passbookQuery = useMemberPassbook(member.id);
  const savingsMut = useRecordSavingsCollection();
  const [filter, setFilter] = useState<SavingsFilter>('ALL');
  const [selectedTx, setSelectedTx] = useState<SavingsTransactionItem | null>(null);

  const transactions = passbookQuery.data?.transactions || [];
  const breakdown = useMemo(
    () =>
      computeSavingsBreakdown(
        passbookQuery.data?.account?.currentBalance ?? data.summary.totalSavings,
        transactions,
      ),
    [passbookQuery.data?.account?.currentBalance, data.summary.totalSavings, transactions],
  );

  const filteredTx = useMemo(() => {
    switch (filter) {
      case 'DEPOSIT':
        return transactions.filter((tx) => tx.transactionType === 'DEPOSIT');
      case 'PENDING':
        return transactions.filter((tx) => tx.verificationStatus === 'PENDING');
      case 'REVERSAL':
        return transactions.filter(
          (tx) =>
            tx.transactionType === 'REVERSAL' ||
            tx.transactionType === 'ADJUSTMENT' ||
            Number(tx.amount) < 0,
        );
      default:
        return transactions;
    }
  }, [transactions, filter]);

  const exportCsv = () => {
    const csv =
      'TransactionNumber,Date,Type,Method,Reference,Amount,BalanceAfter,Status,ReceiptCode\n' +
      transactions
        .map(
          (r) =>
            `"${r.transactionNumber}","${r.transactionDate.slice(0, 10)}","${r.transactionType}","${r.paymentMethod}","${r.transactionReference}",${r.amount},${r.balanceAfter},"${r.verificationStatus}","${r.receipt?.verificationCode || ''}"`,
        )
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `passbook-${member.systemMemberCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (passbookQuery.isLoading) return <LoadingState />;
  if (passbookQuery.isError) {
    return (
      <ErrorState
        message={(passbookQuery.error as Error)?.message || 'Unable to load savings passbook'}
        onRetry={() => passbookQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
            {t('member.passbookTitle', 'Digital Savings Passbook')}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">{t('member.ledgerReadOnly')}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {hasPermission('savings:collect') && shg?.id && member.id && online && (
            <RecordSavingsModal
              shgId={shg.id}
              memberId={member.id}
              defaultAmount={shg?.monthlySavingsTarget || '500.00'}
              onSubmit={(body) => savingsMut.mutate(body)}
              loading={savingsMut.isPending}
            />
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={exportCsv}
            className="min-h-[40px] rounded-xl"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Fintech Passbook Hero Card */}
      <Card className="overflow-hidden rounded-2xl border-emerald-800/15 bg-gradient-to-br from-brand-800 to-brand-700 text-white shadow-card">
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-medium text-emerald-100/90">
                {t('member.verifiedBalance')}
              </p>
              <p className="mt-1 font-mono text-[30px] font-bold tracking-tight tabular-nums sm:text-[34px]">
                {formatCurrencyINR(paiseToRupeesString(breakdown.verifiedAvailablePaise))}
              </p>
              <p className="mt-0.5 font-mono text-[11.5px] text-emerald-100/80">
                {passbookQuery.data?.account?.accountNumber || '—'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white ring-1 ring-white/25">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'te' ? 'రక్షిత ఖాతా' : 'Read-Only Ledger'}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-white/10 p-3.5 sm:grid-cols-3">
            <div>
              <p className="text-[11px] text-emerald-100/80">{t('member.monthlyContribution')}</p>
              <p className="mt-0.5 font-mono text-[15px] font-bold tabular-nums">
                {formatCurrencyINR(paiseToRupeesString(breakdown.currentMonthPaise))}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-emerald-100/80">{t('member.monthlyTarget')}</p>
              <p className="mt-0.5 font-mono text-[15px] font-bold tabular-nums">
                {formatCurrencyINR(shg?.monthlySavingsTarget || '0.00')}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-[11px] text-emerald-100/80">{t('member.pendingBalance')}</p>
              <p className="mt-0.5 font-mono text-[15px] font-bold text-amber-200 tabular-nums">
                {formatCurrencyINR(paiseToRupeesString(breakdown.pendingDepositsPaise))}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Savings filters">
        {(
          [
            { id: 'ALL', label: lang === 'te' ? 'అన్నీ' : 'All', count: transactions.length },
            {
              id: 'DEPOSIT',
              label: lang === 'te' ? 'జమలు' : 'Deposits',
              count: breakdown.depositsCount,
            },
            {
              id: 'PENDING',
              label: lang === 'te' ? 'పెండింగ్' : 'Pending',
              count: breakdown.pendingCount,
            },
            {
              id: 'REVERSAL',
              label: lang === 'te' ? 'రద్దు / సర్దుబాటు' : 'Reversals',
              count: breakdown.reversalsCount,
            },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={cn(
              'inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-semibold transition-colors',
              filter === pill.id
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-line bg-surface text-ink-secondary hover:bg-surface-subtle',
            )}
          >
            <span>{pill.label}</span>
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10.5px]',
                filter === pill.id ? 'bg-white/20 text-white' : 'bg-surface-muted text-ink-muted',
              )}
            >
              {pill.count}
            </span>
          </button>
        ))}
      </div>

      {/* Transaction History */}
      {filteredTx.length === 0 ? (
        <EmptyState
          title={lang === 'te' ? 'లావాదేవీలు లేవు' : 'No matching transactions'}
          description={
            lang === 'te'
              ? 'ఈ ఫిల్టర్‌లో ఎటువంటి పొదుపు లావాదేవీలు కనుగొనబడలేదు.'
              : 'No savings ledger transactions found under the selected filter.'
          }
        />
      ) : (
        <>
          {/* Mobile Transaction Feed (< md) */}
          <div className="space-y-2.5 md:hidden">
            {filteredTx.map((tx) => {
              const isNeg = tx.transactionType === 'REVERSAL' || Number(tx.amount) < 0;
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => setSelectedTx(tx)}
                  className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left shadow-xs transition-all hover:border-brand-300 active:scale-[0.99]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        isNeg ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-brand-700',
                      )}
                    >
                      {isNeg ? (
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-ink-primary">
                        {tx.transactionType} • {tx.paymentMethod}
                      </p>
                      <p className="truncate font-mono text-[11px] text-ink-muted">
                        {formatDateShort(tx.transactionDate)} • {tx.transactionNumber}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={tx.verificationStatus} />
                        {tx.isReversed && <StatusBadge status="REVERSED" label="REVERSED" />}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <div className="text-right">
                      <p
                        className={cn(
                          'font-mono text-[14px] font-bold tabular-nums',
                          isNeg ? 'text-rose-700' : 'text-emerald-800',
                        )}
                      >
                        {isNeg ? '' : '+'}
                        {formatCurrencyINR(tx.amount)}
                      </p>
                      <p className="font-mono text-[10.5px] text-ink-muted tabular-nums">
                        Bal: {formatCurrencyINR(tx.balanceAfter)}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop Clean Passbook Table (>= md) */}
          <div className="hidden md:block">
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Tx Number</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Type / Method</TableHead>
                    <TableHead align="right">Amount</TableHead>
                    <TableHead align="right">Balance After</TableHead>
                    <TableHead>Receipt Code</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTx.map((tx) => (
                    <TableRow
                      key={tx.id}
                      onClick={() => setSelectedTx(tx)}
                      className="cursor-pointer"
                    >
                      <TableCell className="font-mono text-[12px] text-ink-secondary">
                        {tx.transactionNumber}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDateShort(tx.transactionDate)}
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">
                          {tx.transactionType} • {tx.paymentMethod}
                        </span>
                        <div className="font-mono text-[11px] text-ink-muted">
                          {tx.transactionReference}
                        </div>
                      </TableCell>
                      <TableMoneyCell
                        amount={tx.amount}
                        tone={Number(tx.amount) < 0 ? 'danger' : 'positive'}
                      />
                      <TableMoneyCell amount={tx.balanceAfter} />
                      <TableCell className="font-mono text-[12px] text-ink-secondary">
                        {tx.receipt ? (
                          <span className="inline-flex items-center gap-1">
                            <Receipt className="h-3.5 w-3.5 text-brand-700" />
                            {tx.receipt.verificationCode}
                          </span>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={tx.verificationStatus} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </div>
        </>
      )}

      {/* Transaction Detail & Receipt Modal */}
      <Dialog open={Boolean(selectedTx)} onOpenChange={(o) => !o && setSelectedTx(null)}>
        <DialogContent
          title={t('member.txDetails', 'Transaction Receipt Details')}
          description={selectedTx?.transactionNumber}
          className="max-w-md"
        >
          {selectedTx && (
            <div className="space-y-4 text-[13px]">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                  {selectedTx.transactionType} • {selectedTx.paymentMethod}
                </p>
                <p
                  className={cn(
                    'mt-1 font-mono text-[26px] font-bold tabular-nums',
                    Number(selectedTx.amount) < 0 ? 'text-rose-700' : 'text-emerald-800',
                  )}
                >
                  {formatCurrencyINR(selectedTx.amount)}
                </p>
                <div className="mt-2 flex justify-center gap-1.5">
                  <StatusBadge status={selectedTx.verificationStatus} />
                  {selectedTx.isReversed && <StatusBadge status="REVERSED" label="REVERSED" />}
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-line bg-surface-subtle p-3.5">
                <div className="flex justify-between gap-3">
                  <span className="text-ink-muted">Date</span>
                  <span className="font-medium text-ink-primary">
                    {formatDateShort(selectedTx.transactionDate)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-ink-muted">Reference</span>
                  <span className="font-mono text-ink-primary">{selectedTx.transactionReference}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-ink-muted">Balance After</span>
                  <span className="font-mono font-semibold text-ink-primary tabular-nums">
                    {formatCurrencyINR(selectedTx.balanceAfter)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-ink-muted">Receipt Code</span>
                  <span className="font-mono font-semibold text-brand-800">
                    {selectedTx.receipt?.verificationCode || '—'}
                  </span>
                </div>
              </div>

              <p className="flex items-start gap-2 rounded-xl border border-line bg-surface p-3 text-[11.5px] text-ink-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <span>{t('member.ledgerReadOnly')}</span>
              </p>

              <Button
                type="button"
                variant="outline"
                className="min-h-[44px] w-full rounded-xl"
                onClick={() => setSelectedTx(null)}
              >
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
