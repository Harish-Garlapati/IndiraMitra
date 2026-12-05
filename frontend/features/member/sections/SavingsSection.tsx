'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  ChevronRight,
  Clock,
  Download,
  Lock,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  useAuth,
  useI18n,
  useMemberPassbook,
  useOnlineStatus,
  useRecordSavingsCollection,
} from '@/hooks';
import { cn, formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import type { MemberDashboardPayload, SavingsTransactionItem } from '@/services';
import { RecordSavingsModal } from '../components/RecordSavingsModal';
import {
  computeMonthlySavingsSeries,
  computeSavingsBreakdown,
  decimalToPaise,
  paiseToRupeesString,
} from '../lib/member-metrics';
import { EmptyLedgerIllustration, GoldCoinsIllustration } from '../components/SakhiIllustrations';

type SavingsTab = 'OVERVIEW' | 'TRANSACTIONS';
type SavingsFilter = 'ALL' | 'DEPOSIT' | 'PENDING' | 'REVERSAL';

export function SavingsSection({ data }: { data: MemberDashboardPayload }) {
  const { hasPermission } = useAuth();
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const { member, shg } = data;
  const passbookQuery = useMemberPassbook(member.id);
  const savingsMut = useRecordSavingsCollection();
  const [tab, setTab] = useState<SavingsTab>('OVERVIEW');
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
  const monthlySeries = useMemo(() => computeMonthlySavingsSeries(transactions, 6), [transactions]);

  const targetPaise = decimalToPaise(shg?.monthlySavingsTarget || '0');
  const goalPct =
    targetPaise > 0n
      ? Math.min(100, Math.round(Number((breakdown.currentMonthPaise * 10000n) / targetPaise) / 100))
      : 0;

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

  const displayedTransactions = tab === 'OVERVIEW' ? filteredTx.slice(0, 5) : filteredTx;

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
    <div className="space-y-4 sm:space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[21px] font-extrabold tracking-tight text-ink-primary sm:text-[25px]">
            {t('member.passbookTitle', 'Digital Savings Passbook')}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-ink-secondary">{t('member.ledgerReadOnly')}</p>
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
            onClick={exportCsv}
            className="min-h-[44px] rounded-xl border-line bg-surface"
          >
            <Download className="h-4 w-4 text-brand-700" aria-hidden="true" />
            {lang === 'te' ? 'CSV డౌన్‌లోడ్' : 'Export CSV'}
          </Button>
        </div>
      </div>

      {/* Overview | Transactions Segmented Pill Bar */}
      <div
        role="tablist"
        aria-label="Savings view switch"
        className="grid grid-cols-2 rounded-full border border-line bg-surface p-1 shadow-2xs sm:max-w-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'OVERVIEW'}
          onClick={() => setTab('OVERVIEW')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'OVERVIEW'
              ? 'bg-brand-700 text-white shadow-xs'
              : 'text-ink-secondary hover:text-ink-primary',
          )}
        >
          {lang === 'te' ? 'సమీక్ష' : 'Overview'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'TRANSACTIONS'}
          onClick={() => setTab('TRANSACTIONS')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'TRANSACTIONS'
              ? 'bg-brand-700 text-white shadow-xs'
              : 'text-ink-secondary hover:text-ink-primary',
          )}
        >
          {lang === 'te'
            ? `లావాదేవీలు (${transactions.length})`
            : `Transactions (${transactions.length})`}
        </button>
      </div>

      {/* Signature Forest Vault Passbook Hero Card */}
      <Card className="relative overflow-hidden rounded-2xl border-brand-800/15 bg-gradient-to-br from-[#075B46] via-[#0A7358] to-[#10A981] text-white shadow-elevated">
        <div
          aria-hidden="true"
          className="h-[2.5px] w-full bg-gradient-to-r from-[#D99A38] via-[#E8B968]/40 to-transparent"
        />
        <CardContent className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>{lang === 'te' ? 'రక్షిత ఖాతా' : 'Verified Ledger Balance'}</span>
              </div>
              <p className="mt-2.5 text-[13px] font-medium text-brand-100">
                {t('member.verifiedBalance')}
              </p>
              <p className="mt-0.5 font-display text-[34px] font-extrabold leading-none tracking-tight tabular-nums sm:text-[38px]">
                {formatCurrencyINR(paiseToRupeesString(breakdown.verifiedAvailablePaise))}
              </p>
              <p className="mt-1.5 font-mono text-[11.5px] text-brand-100/90">
                {passbookQuery.data?.account?.accountNumber || '—'}
              </p>
            </div>
            <GoldCoinsIllustration className="h-20 w-20 sm:h-24 sm:w-24" />
          </div>
        </CardContent>
      </Card>

      {/* Overview Split Tiles + Progress + Trend Chart */}
      {tab === 'OVERVIEW' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Card className="rounded-2xl shadow-card">
              <CardContent className="flex h-full flex-col justify-between gap-2 p-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand-200 bg-brand-50 text-brand-700">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="min-w-0 text-[12px] font-semibold leading-tight text-ink-secondary">
                    {t('member.monthlyContribution')}
                  </p>
                </div>
                <div>
                  <p className="font-display text-[20px] font-extrabold text-ink-primary tabular-nums sm:text-[22px]">
                    {formatCurrencyINR(paiseToRupeesString(breakdown.currentMonthPaise))}
                  </p>
                  <div className="mt-1.5">
                    <StatusBadge
                      status={breakdown.currentMonthPaise > 0n ? 'PAID' : 'PENDING'}
                      label={
                        breakdown.currentMonthPaise > 0n
                          ? lang === 'te'
                            ? 'చెల్లించారు'
                            : 'Paid'
                          : lang === 'te'
                            ? 'పెండింగ్'
                            : 'Pending'
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl shadow-card">
              <CardContent className="flex h-full flex-col justify-between gap-2 p-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-saffron-200 bg-saffron-50 text-saffron-600">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="min-w-0 text-[12px] font-semibold leading-tight text-ink-secondary">
                    {t('member.pendingBalance')}
                  </p>
                </div>
                <div>
                  <p className="font-display text-[20px] font-extrabold text-ink-primary tabular-nums sm:text-[22px]">
                    {formatCurrencyINR(paiseToRupeesString(breakdown.pendingDepositsPaise))}
                  </p>
                  <div className="mt-1.5">
                    <StatusBadge
                      status={breakdown.pendingDepositsPaise > 0n ? 'PENDING' : 'VERIFIED'}
                      label={
                        breakdown.pendingDepositsPaise > 0n
                          ? lang === 'te'
                            ? 'ఆమోదం పెండింగ్'
                            : 'Pending Review'
                          : lang === 'te'
                            ? 'ధృవీకరించబడింది'
                            : 'All Verified'
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Monthly Savings Goal Progress Bar */}
          <Card className="rounded-2xl shadow-card">
            <CardContent className="space-y-2.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[15px] font-bold text-ink-primary">
                  {lang === 'te' ? 'నెలవారీ పొదుపు పురోగతి' : 'Savings Progress'}
                </span>
                <span className="font-display text-[15px] font-extrabold text-brand-700 tabular-nums">
                  {goalPct}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full border border-line bg-canvas">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#075B46] to-[#10A981] transition-all duration-300"
                  style={{ width: `${goalPct}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-secondary">
                <span>
                  <strong className="font-display font-bold text-ink-primary tabular-nums">
                    {formatCurrencyINR(paiseToRupeesString(breakdown.currentMonthPaise))}
                  </strong>{' '}
                  / {formatCurrencyINR(shg?.monthlySavingsTarget || '0.00')}{' '}
                  {t('member.monthlyTarget')}
                </span>
                <span className="text-[11.5px] font-medium text-ink-muted">
                  {breakdown.currentMonthLabel || '—'}
                </span>
              </div>
            </CardContent>
          </Card>

          {monthlySeries.length > 0 && (
            <Card className="rounded-2xl shadow-card">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-[15px]">
                  <span>{t('member.savingsTrend', 'Savings Trend')}</span>
                  <span className="text-[11.5px] font-semibold text-ink-muted">
                    INR ({monthlySeries.length}m)
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={monthlySeries}
                      margin={{ top: 8, right: 6, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E8DCD0" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#6C7F78' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#6C7F78' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrencyINR(value)}
                        contentStyle={{
                          borderRadius: '12px',
                          borderColor: '#E8DCD0',
                          backgroundColor: '#FFFFFF',
                          fontSize: '12px',
                        }}
                      />
                      <Bar
                        dataKey="verifiedRupees"
                        name={t('member.verifiedBalance')}
                        fill="#075B46"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={28}
                      />
                      <Bar
                        dataKey="pendingRupees"
                        name={t('member.pendingBalance')}
                        fill="#D99A38"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={28}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Filter Pills (>= 44px touch height) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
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
                label: lang === 'te' ? 'రద్దులు' : 'Reversals',
                count: breakdown.reversalsCount,
              },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={cn(
                'inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 text-[12.5px] font-semibold transition-colors',
                filter === pill.id
                  ? 'border-brand-700 bg-brand-700 text-white'
                  : 'border-line bg-surface text-ink-secondary hover:bg-surface-subtle',
              )}
            >
              <span>{pill.label}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10.5px]',
                  filter === pill.id ? 'bg-white/20 text-white' : 'bg-[#f2eee5] text-ink-muted',
                )}
              >
                {pill.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Transaction History Feed / Table */}
      {displayedTransactions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-4 py-10 text-center">
          <EmptyLedgerIllustration />
          <p className="mt-3 font-display text-[15px] font-bold text-ink-primary">
            {lang === 'te' ? 'లావాదేవీలు లేవు' : 'No matching transactions'}
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            {lang === 'te'
              ? 'ఈ ఫిల్టర్‌లో ఎటువంటి పొదుపు లావాదేవీలు కనుగొనబడలేదు.'
              : 'No savings ledger transactions found under the selected filter.'}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Transaction Feed (< md) */}
          <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card md:hidden">
            {displayedTransactions.map((tx) => {
              const isNeg = tx.transactionType === 'REVERSAL' || Number(tx.amount) < 0;
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => setSelectedTx(tx)}
                  className="flex min-h-[72px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle active:bg-brand-50/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-canvas',
                        isNeg ? 'text-rose-700' : 'text-brand-700',
                      )}
                    >
                      {isNeg ? (
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-bold text-ink-primary">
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
                          'font-display text-[15.5px] font-extrabold tabular-nums',
                          isNeg ? 'text-rose-700' : 'text-brand-700',
                        )}
                      >
                        {isNeg ? '' : '+'}
                        {formatCurrencyINR(tx.amount)}
                      </p>
                      <p className="text-[11px] text-ink-muted tabular-nums">
                        {formatCurrencyINR(tx.balanceAfter)}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </div>
                </button>
              );
            })}

            {tab === 'OVERVIEW' && filteredTx.length > 5 && (
              <div className="p-3">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[44px] w-full rounded-xl"
                  onClick={() => setTab('TRANSACTIONS')}
                >
                  {t('common.viewAll')} ({filteredTx.length})
                </Button>
              </div>
            )}
          </div>

          {/* Desktop Passbook Table (>= md) */}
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
                  {displayedTransactions.map((tx) => (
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
                        <span className="font-semibold">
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
              <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                  {selectedTx.transactionType} • {selectedTx.paymentMethod}
                </p>
                <p
                  className={cn(
                    'mt-1 font-display text-[30px] font-extrabold tabular-nums',
                    Number(selectedTx.amount) < 0 ? 'text-rose-700' : 'text-brand-700',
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
                  <span className="text-ink-muted">{lang === 'te' ? 'తేదీ' : 'Date'}</span>
                  <span className="font-semibold text-ink-primary">
                    {formatDateShort(selectedTx.transactionDate)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-ink-muted">{lang === 'te' ? 'రిఫరెన్స్' : 'Reference'}</span>
                  <span className="font-mono text-ink-primary">{selectedTx.transactionReference}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-ink-muted">
                    {lang === 'te' ? 'తరువాతి నిల్వ' : 'Balance After'}
                  </span>
                  <span className="font-display font-bold text-ink-primary tabular-nums">
                    {formatCurrencyINR(selectedTx.balanceAfter)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-ink-muted">
                    {lang === 'te' ? 'రసీదు కోడ్' : 'Receipt Code'}
                  </span>
                  <span className="font-mono font-bold text-brand-700">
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
                {t('common.close', 'Close')}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
