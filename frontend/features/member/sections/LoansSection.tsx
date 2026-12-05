'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CreditCard,
  FileText,
  Landmark,
} from 'lucide-react';
import { useApplyLoan, useI18n, useLoanApplications, useLoans, useOnlineStatus } from '@/hooks';
import { cn, formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';
import { LoanRequestModal } from '../components/LoanRequestModal';
import { LoanScheduleModal } from '../components/LoanScheduleModal';
import {
  computeLoanMetrics,
  decimalToPaise,
  paiseToRupeesString,
} from '../lib/member-metrics';
import { GoldCoinsIllustration, NoLoansIllustration } from '../components/SakhiIllustrations';

type LoanTab = 'LOANS' | 'APPLICATIONS';

export function LoansSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const { member, shg } = data;
  const loansQuery = useLoans();
  const loanAppsQuery = useLoanApplications();
  const loanAppMut = useApplyLoan();

  const [tab, setTab] = useState<LoanTab>('LOANS');
  const [expandedLoanId, setExpandedLoanId] = useState<number | null>(null);

  const myLoans = useMemo(
    () => (loansQuery.data || []).filter((l) => l.memberId === member.id),
    [loansQuery.data, member.id],
  );
  const myApps = useMemo(
    () => (loanAppsQuery.data || []).filter((a) => a.memberId === member.id),
    [loanAppsQuery.data, member.id],
  );
  const portfolio = useMemo(() => computeLoanMetrics(myLoans), [myLoans]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
            {t('member.loansTitle', 'Loans & EMI Repayment Schedule')}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            {lang === 'te'
              ? 'అసలు, వడ్డీ మరియు ఈఎంఐ వాయిదాల పూర్తి వివరాలు.'
              : 'Principal, interest, overdue alerts, and upcoming EMI installment schedules.'}
          </p>
        </div>

        {shg?.id && member.id && online && (
          <LoanRequestModal
            shgId={shg.id}
            memberId={member.id}
            onSubmit={(body) => loanAppMut.mutate(body)}
            loading={loanAppMut.isPending}
          />
        )}
      </div>

      {/* Portfolio Summary Card */}
      <Card className="overflow-hidden rounded-2xl border-brand-800/15 bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 text-white shadow-elevated">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11.5px] font-medium text-brand-100">
                {t('member.outstandingPrincipal')}
              </p>
              <p className="mt-1 font-mono text-[28px] font-bold tracking-tight tabular-nums sm:text-[32px]">
                {formatCurrencyINR(paiseToRupeesString(portfolio.outstandingPrincipalPaise))}
              </p>
            </div>
            <GoldCoinsIllustration className="h-14 w-14" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-white/12 p-3 text-[12px]">
            <div>
              <span className="text-brand-100">
                {lang === 'te' ? 'యాక్టివ్ రుణాలు' : 'Active Loans'}
              </span>
              <p className="mt-0.5 font-mono text-[16px] font-bold tabular-nums">
                {portfolio.activeLoans.length}
              </p>
            </div>
            <div>
              <span className="text-brand-100">{t('member.repaymentProgress')}</span>
              <p className="mt-0.5 font-mono text-[16px] font-bold tabular-nums">
                {portfolio.repaymentProgressPct}%
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* My Loans | Applications Segmented Pill Bar (Board 2 Screen 4) */}
      <div
        role="tablist"
        aria-label="Loans view tabs"
        className="grid grid-cols-2 rounded-full border border-brand-200 bg-brand-50/70 p-1 sm:max-w-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'LOANS'}
          onClick={() => setTab('LOANS')}
          className={cn(
            'min-h-[40px] rounded-full px-4 text-[13px] font-semibold transition-all',
            tab === 'LOANS' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
          )}
        >
          {lang === 'te' ? 'నా రుణాలు' : `My Loans (${myLoans.length})`}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'APPLICATIONS'}
          onClick={() => setTab('APPLICATIONS')}
          className={cn(
            'min-h-[40px] rounded-full px-4 text-[13px] font-semibold transition-all',
            tab === 'APPLICATIONS' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
          )}
        >
          {lang === 'te' ? 'దరఖాస్తులు' : `Applications (${myApps.length})`}
        </button>
      </div>

      {portfolio.overdueLoans.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-[13px] font-medium text-rose-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              {lang === 'te'
                ? 'గడువు దాటిన రుణ ఖాతా గమనిక'
                : `${portfolio.overdueLoans.length} Overdue Loan Account`}
            </p>
            <p className="mt-0.5 text-[12px] text-rose-800">
              {lang === 'te'
                ? 'దయచేసి తదుపరి వాయిదా చెల్లింపు వివరాలను షెడ్యూల్‌లో పరిశీలించండి.'
                : 'Open the EMI schedule below to review pending overdue installments.'}
            </p>
          </div>
        </div>
      )}

      {loansQuery.isLoading ? (
        <LoadingState />
      ) : loansQuery.isError ? (
        <ErrorState
          message={(loansQuery.error as Error)?.message || 'Failed to load loans'}
          onRetry={() => loansQuery.refetch()}
        />
      ) : tab === 'LOANS' ? (
        <div className="space-y-4">
          {myLoans.length === 0 ? (
            <Card className="rounded-2xl shadow-card">
              <CardContent className="space-y-4 px-5 py-8 text-center">
                <NoLoansIllustration />
                <div>
                  <h2 className="text-[17px] font-bold text-ink-primary">
                    {t('member.noActiveLoans', 'No Active Loans')}
                  </h2>
                  <p className="mx-auto mt-1 max-w-sm text-[13px] text-ink-muted">
                    {t('member.noActiveLoansDesc')}
                  </p>
                </div>

                {/* Quick Navigation Helper Rows matching Board 1 Screen 5 */}
                <div className="space-y-2 pt-2 text-left">
                  <button
                    type="button"
                    onClick={() => setTab('APPLICATIONS')}
                    className="flex min-h-[52px] w-full items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle px-4 py-2.5 text-[13.5px] font-semibold text-ink-primary hover:border-brand-300"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-brand-700" aria-hidden="true" />
                      {t('member.loanApps', 'Submitted Loan Applications')} ({myApps.length})
                    </span>
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </button>

                  <Link
                    href="/member/payments"
                    className="flex min-h-[52px] w-full items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle px-4 py-2.5 text-[13.5px] font-semibold text-ink-primary hover:border-brand-300"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <CreditCard className="h-4 w-4 text-brand-700" aria-hidden="true" />
                      {lang === 'te' ? 'చెల్లింపు చరిత్ర చూడండి' : 'View Loan Payment History'}
                    </span>
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ) : (
            myLoans.map((loan) => {
              const sanc = decimalToPaise(loan.sanctionedPrincipal);
              const out = decimalToPaise(loan.outstandingPrincipal);
              const repaid = sanc > out ? sanc - out : 0n;
              const pct =
                sanc > 0n
                  ? Math.min(100, Math.round(Number((repaid * 10000n) / sanc) / 100))
                  : 0;
              const nextInst = loan.schedules?.[0]?.installments?.[0] || null;
              const isExpanded = expandedLoanId === loan.id;

              return (
                <Card key={loan.id} className="rounded-2xl shadow-card">
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <CardTitle className="flex flex-wrap items-center gap-2 text-[15px]">
                          <Landmark className="h-4 w-4 text-brand-700" aria-hidden="true" />
                          <span className="font-mono">{loan.loanNumber}</span>
                          <StatusBadge status={loan.status} />
                        </CardTitle>
                        <CardDescription className="mt-1">
                          {loan.lenderName} ({loan.lenderCategory.replace(/_/g, ' ')})
                          {loan.loanApplication?.purpose
                            ? ` • ${loan.loanApplication.purpose}`
                            : ''}
                        </CardDescription>
                      </div>
                      <LoanScheduleModal loanId={loan.id} loanNumber={loan.loanNumber} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3.5">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[12px]">
                        <span className="text-ink-muted">{t('member.repaymentProgress')}</span>
                        <span className="font-mono font-semibold text-brand-800">{pct}%</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full bg-brand-700 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface-subtle p-3.5 text-[12.5px] sm:grid-cols-4">
                      <div>
                        <span className="text-ink-muted">Sanctioned</span>
                        <p className="mt-0.5 font-mono font-semibold text-ink-primary tabular-nums">
                          {formatCurrencyINR(loan.sanctionedPrincipal)}
                        </p>
                      </div>
                      <div>
                        <span className="text-ink-muted">{t('member.outstandingPrincipal')}</span>
                        <p className="mt-0.5 font-mono font-semibold text-saffron-700 tabular-nums">
                          {formatCurrencyINR(loan.outstandingPrincipal)}
                        </p>
                      </div>
                      <div>
                        <span className="text-ink-muted">Interest Due</span>
                        <p className="mt-0.5 font-mono font-semibold text-ink-primary tabular-nums">
                          {formatCurrencyINR(loan.outstandingInterest)}
                        </p>
                      </div>
                      <div>
                        <span className="text-ink-muted">Rate / Tenure</span>
                        <p className="mt-0.5 font-semibold text-ink-primary">
                          {loan.annualInterestRate}% • {loan.tenureMonths}m
                        </p>
                      </div>
                    </div>

                    {nextInst && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200/80 bg-brand-50/70 px-3.5 py-2.5 text-[12.5px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink-primary">
                          <Calendar className="h-4 w-4 text-brand-700" aria-hidden="true" />
                          {t('member.nextEmi')} #{nextInst.installmentNumber} •{' '}
                          {formatDateShort(nextInst.dueDate)}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-brand-800 tabular-nums">
                            {formatCurrencyINR(nextInst.totalDue)}
                          </span>
                          <StatusBadge status={nextInst.status} />
                        </div>
                      </div>
                    )}

                    {/* Expandable Principal / Interest Separation & Direct Payment Ref link */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
                      <button
                        type="button"
                        onClick={() => setExpandedLoanId(isExpanded ? null : loan.id)}
                        className="inline-flex min-h-[38px] items-center gap-1 text-[12.5px] font-semibold text-brand-700 hover:underline"
                      >
                        {isExpanded
                          ? lang === 'te'
                            ? 'వివరాలు దాచు'
                            : 'Hide Account Details'
                          : lang === 'te'
                            ? 'పూర్తి వివరాలు చూడండి'
                            : 'View Principal & Interest Split'}
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>

                      <Link href="/member/payments">
                        <Button size="sm" variant="outline" className="min-h-[38px] rounded-xl">
                          <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                          {lang === 'te' ? 'చెల్లింపు నమోదు' : 'Record EMI Ref'}
                        </Button>
                      </Link>
                    </div>

                    {isExpanded && (
                      <div className="space-y-2 rounded-xl border border-line bg-surface-subtle p-3.5 text-[12px] text-ink-secondary">
                        <div className="flex justify-between">
                          <span>Principal Repaid to Date</span>
                          <span className="font-mono font-semibold text-brand-800">
                            {formatCurrencyINR(paiseToRupeesString(repaid))}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Principal Outstanding (Separated Ledger)</span>
                          <span className="font-mono font-semibold text-ink-primary">
                            {formatCurrencyINR(loan.outstandingPrincipal)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Accrued Interest Due</span>
                          <span className="font-mono font-semibold text-ink-primary">
                            {formatCurrencyINR(loan.outstandingInterest)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Repayment Frequency / Category</span>
                          <span className="font-medium text-ink-primary">
                            Monthly • {loan.lenderCategory.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      ) : (
        <Card className="rounded-2xl shadow-card">
          <CardHeader>
            <CardTitle className="text-[15px]">{t('member.loanApps')}</CardTitle>
          </CardHeader>
          <CardContent>
            {myApps.length === 0 ? (
              <EmptyState
                title="No loan applications"
                description="Submit a loan request with group resolution reference."
              />
            ) : (
              <div className="space-y-2.5">
                {myApps.map((app) => (
                  <div
                    key={app.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle/60 p-3.5 text-[13px]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-primary">
                        {app.applicationNumber} • {app.purpose}
                      </p>
                      <p className="text-[12px] text-ink-muted">
                        {app.lenderName} • Resolution: {app.groupResolutionRef}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-semibold tabular-nums">
                        {formatCurrencyINR(app.requestedPrincipal)}
                      </p>
                      <StatusBadge status={app.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
