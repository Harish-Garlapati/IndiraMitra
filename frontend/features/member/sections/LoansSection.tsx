'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Calendar,
  ChevronRight,
  CreditCard,
  FileText,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { useApplyLoan, useI18n, useLoanApplications, useLoans, useOnlineStatus } from '@/hooks';
import { cn, formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import type { LoanAccountItem, MemberDashboardPayload } from '@/services';
import { LoanRequestModal } from '../components/LoanRequestModal';
import { LoanScheduleModal } from '../components/LoanScheduleModal';
import {
  computeLoanMetrics,
  decimalToPaise,
  paiseToRupeesString,
} from '../lib/member-metrics';
import { NoLoansIllustration } from '../components/SakhiIllustrations';

type LoanTab = 'LOANS' | 'APPLICATIONS';

export function LoansSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const { member, shg } = data;
  const loansQuery = useLoans();
  const loanAppsQuery = useLoanApplications();
  const loanAppMut = useApplyLoan();

  const [tab, setTab] = useState<LoanTab>('LOANS');
  const [detailLoan, setDetailLoan] = useState<LoanAccountItem | null>(null);

  const myLoans = useMemo(() => {
    const rank = (status: string) =>
      status === 'OVERDUE' ? 0 : status === 'ACTIVE' || status === 'DISBURSED' ? 1 : 2;
    return (loansQuery.data || [])
      .filter((l) => l.memberId === member.id)
      .slice()
      .sort((a, b) => rank(a.status) - rank(b.status) || b.id - a.id);
  }, [loansQuery.data, member.id]);
  const myApps = useMemo(
    () => (loanAppsQuery.data || []).filter((a) => a.memberId === member.id),
    [loanAppsQuery.data, member.id],
  );
  const portfolio = useMemo(() => computeLoanMetrics(myLoans), [myLoans]);

  return (
    <div className="space-y-3.5 sm:space-y-4">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="font-display text-[19px] font-extrabold leading-tight tracking-tight text-ink-primary sm:text-[23px]">
            {t('member.loansTitle', 'Loans & EMI Repayment Schedule')}
          </h1>
          <p className="mt-0.5 text-[12px] leading-snug text-ink-secondary">
            {lang === 'te'
              ? 'అసలు, వడ్డీ మరియు ఈఎంఐ వాయిదాల పూర్తి వివరాలు.'
              : 'Separated principal, interest & upcoming EMI schedules.'}
          </p>
        </div>

        {shg?.id && member.id && online && (
          <div className="shrink-0">
            <LoanRequestModal
              shgId={shg.id}
              memberId={member.id}
              onSubmit={(body) => loanAppMut.mutate(body)}
              loading={loanAppMut.isPending}
            />
          </div>
        )}
      </div>

      {/* Multi-Loan Portfolio Summary Banner (when member holds >1 loan) */}
      {myLoans.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand-800/15 bg-gradient-to-r from-[#075B46] to-[#10A981] px-4 py-3 text-white shadow-card">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-100">
              {t('member.outstandingPrincipal')} ({portfolio.activeLoans.length}{' '}
              {lang === 'te' ? 'యాక్టివ్' : 'Active'})
            </p>
            <p className="font-display text-[22px] font-extrabold tabular-nums">
              {formatCurrencyINR(paiseToRupeesString(portfolio.outstandingPrincipalPaise))}
            </p>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 font-display text-[13px] font-bold tabular-nums">
            {portfolio.repaymentProgressPct}% {lang === 'te' ? 'చెల్లించబడింది' : 'Repaid'}
          </span>
        </div>
      )}

      {/* My Loans | Applications Segmented Pill Bar (>= 44px touch height) */}
      <div
        role="tablist"
        aria-label="Loans view tabs"
        className="grid grid-cols-2 rounded-full border border-line bg-surface p-1 shadow-2xs sm:max-w-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'LOANS'}
          onClick={() => setTab('LOANS')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'LOANS'
              ? 'bg-brand-700 text-white shadow-xs'
              : 'text-ink-secondary hover:text-ink-primary',
          )}
        >
          {lang === 'te' ? `నా రుణాలు (${myLoans.length})` : `My Loans (${myLoans.length})`}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'APPLICATIONS'}
          onClick={() => setTab('APPLICATIONS')}
          className={cn(
            'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-all',
            tab === 'APPLICATIONS'
              ? 'bg-brand-700 text-white shadow-xs'
              : 'text-ink-secondary hover:text-ink-primary',
          )}
        >
          {lang === 'te' ? `దరఖాస్తులు (${myApps.length})` : `Applications (${myApps.length})`}
        </button>
      </div>

      {portfolio.overdueLoans.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-[13px] font-medium text-rose-900"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
          <div>
            <p className="font-display font-bold">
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
          isOffline={!online}
          message={(loansQuery.error as Error)?.message || 'Failed to load loans'}
          onRetry={() => void loansQuery.refetch()}
        />
      ) : tab === 'LOANS' ? (
        <div className="space-y-4">
          {myLoans.length === 0 ? (
            /* SCREEN 13: EMPTY LOANS STATE */
            <div className="space-y-4">
              <Card className="rounded-2xl shadow-card">
                <CardContent className="space-y-4 px-5 py-7 text-center">
                  <NoLoansIllustration />
                  <div>
                    <h2 className="font-display text-[20px] font-extrabold text-ink-primary">
                      {t('member.noActiveLoans', 'No Active Loans')}
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-ink-secondary">
                      {t('member.noActiveLoansDesc')}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
                <button
                  type="button"
                  onClick={() => setTab('APPLICATIONS')}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle"
                >
                  <span className="inline-flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-200 bg-brand-50 text-brand-700">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-display text-[14px] font-bold text-ink-primary">
                      {t('member.loanApps', 'Submitted Loan Applications')} ({myApps.length})
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                </button>

                <Link
                  href="/member/payments"
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-subtle"
                >
                  <span className="inline-flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-saffron-200 bg-saffron-50 text-saffron-600">
                      <CreditCard className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-display text-[14px] font-bold text-ink-primary">
                      {lang === 'te' ? 'చెల్లింపు చరిత్ర చూడండి' : 'View Loan Payment History'}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            /* SCREENS 11 & 12: ACTIVE LOAN CARD MATCHING BOARD 2 MID-3 & BOARD 3 BOT-3 */
            myLoans.map((loan) => {
              const sanc = decimalToPaise(loan.sanctionedPrincipal);
              const out = decimalToPaise(loan.outstandingPrincipal);
              const repaid = sanc > out ? sanc - out : 0n;
              const pct =
                sanc > 0n
                  ? Math.min(100, Math.round(Number((repaid * 10000n) / sanc) / 100))
                  : 0;
              const nextInst = loan.schedules?.[0]?.installments?.[0] || null;

              return (
                <Card
                  key={loan.id}
                  className="overflow-hidden rounded-2xl border-l-4 border-l-saffron-500 shadow-card"
                >
                  <CardContent className="space-y-4 p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={loan.status} />
                          <span className="font-mono text-[11.5px] font-semibold text-ink-muted">
                            {loan.loanNumber}
                          </span>
                        </div>
                        <p className="mt-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                          {t('member.outstandingPrincipal')}
                        </p>
                        <p className="mt-0.5 font-display text-[30px] font-extrabold leading-none tracking-tight text-ink-primary tabular-nums">
                          {formatCurrencyINR(loan.outstandingPrincipal)}
                        </p>
                        <p className="mt-1.5 text-[12.5px] font-medium text-ink-secondary">
                          {loan.lenderName}
                          {loan.loanApplication?.purpose
                            ? ` • ${loan.loanApplication.purpose}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    {/* Progress bar matching Board 3 Bot-3 */}
                    <div className="space-y-1.5">
                      <div className="h-2.5 w-full overflow-hidden rounded-full border border-line bg-canvas">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#075B46] to-[#10A981] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[12px] text-ink-muted">
                        <span>
                          {lang === 'te' ? 'మంజూరు:' : 'Sanctioned:'}{' '}
                          <strong className="font-display font-bold text-ink-primary tabular-nums">
                            {formatCurrencyINR(loan.sanctionedPrincipal)}
                          </strong>
                        </span>
                        <span className="font-display font-extrabold text-brand-700 tabular-nums">
                          {pct}% {lang === 'te' ? 'చెల్లించారు' : 'Repaid'}
                        </span>
                      </div>
                    </div>

                    {/* Separated Next EMI Box (Board 2 & Board 3) */}
                    {nextInst && (
                      <div className="space-y-2 rounded-2xl border border-[#c3ded0] bg-brand-50/70 p-3.5 text-[12.5px]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-display font-bold text-brand-700">
                            <Calendar className="h-4 w-4 text-brand-700" aria-hidden="true" />
                            {t('member.nextEmi')} #{nextInst.installmentNumber} •{' '}
                            {formatDateShort(nextInst.dueDate)}
                          </span>
                          <StatusBadge status={nextInst.status} />
                        </div>

                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display text-[22px] font-extrabold text-ink-primary tabular-nums">
                            {formatCurrencyINR(nextInst.totalDue)}
                          </span>
                          <span className="text-[11.5px] font-semibold text-ink-muted">
                            {loan.annualInterestRate}% p.a. • {loan.tenureMonths}m
                          </span>
                        </div>

                        <div className="flex flex-wrap justify-between gap-2 border-t border-brand-200/70 pt-2 text-[12px] text-ink-secondary">
                          <span>
                            {lang === 'te' ? 'అసలు:' : 'Principal:'}{' '}
                            <strong className="font-display font-bold text-ink-primary tabular-nums">
                              {formatCurrencyINR(nextInst.principalDue)}
                            </strong>
                          </span>
                          <span>
                            {lang === 'te' ? 'వడ్డీ:' : 'Interest:'}{' '}
                            <strong className="font-display font-bold text-ink-primary tabular-nums">
                              {formatCurrencyINR(nextInst.interestDue)}
                            </strong>
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Board 2 & Board 3 Structured Action Links + Primary Payment CTA */}
                    <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-subtle/50">
                      <div className="flex items-center justify-between px-3 py-2">
                        <LoanScheduleModal
                          loanId={loan.id}
                          loanNumber={loan.loanNumber}
                          sanctionedPrincipal={loan.sanctionedPrincipal}
                          outstandingPrincipal={loan.outstandingPrincipal}
                          loanStatus={loan.status}
                        />
                        <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      </div>

                      <button
                        type="button"
                        onClick={() => setDetailLoan(loan)}
                        className="flex min-h-[50px] w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-surface-subtle"
                      >
                        <span className="inline-flex items-center gap-2.5 text-[13.5px] font-bold text-ink-primary">
                          <Info className="h-4 w-4 text-brand-700" aria-hidden="true" />
                          <span>
                            {lang === 'te'
                              ? 'రుణ పూర్తి వివరాలు & అసలు/వడ్డీ ఖాతా'
                              : 'Loan Details & Principal/Interest Split'}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      </button>
                    </div>

                    {loan.status !== 'CLOSED' && (
                      <Link href="/member/payments" className="block">
                        <Button className="min-h-[48px] w-full rounded-full bg-brand-700 font-bold hover:bg-brand-600">
                          <CreditCard className="h-4 w-4" aria-hidden="true" />
                          {lang === 'te' ? 'ఈఎంఐ చెల్లింపు నమోదు' : 'Record EMI Reference'}
                        </Button>
                      </Link>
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
            <CardTitle className="text-[15.5px]">{t('member.loanApps')}</CardTitle>
          </CardHeader>
          <CardContent>
            {myApps.length === 0 ? (
              <EmptyState
                title={lang === 'te' ? 'రుణ దరఖాస్తులు లేవు' : 'No loan applications'}
                description={
                  lang === 'te'
                    ? 'సంఘ తీర్మానం రిఫరెన్స్‌తో కొత్త రుణ దరఖాస్తును సమర్పించండి.'
                    : 'Submit a loan request with group resolution reference.'
                }
              />
            ) : (
              <div className="space-y-2.5">
                {myApps.map((app) => (
                  <div
                    key={app.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle/80 p-3.5 text-[13px]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-primary">
                        {app.applicationNumber} • {app.purpose}
                      </p>
                      <p className="text-[12px] text-ink-muted">
                        {app.lenderName} • {app.groupResolutionRef}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-[15px] font-bold text-ink-primary tabular-nums">
                        {formatCurrencyINR(app.requestedPrincipal)}
                      </p>
                      <div className="mt-1 flex justify-end">
                        <StatusBadge status={app.status} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* SCREEN 15: LOAN DETAILS MODAL */}
      <Dialog open={Boolean(detailLoan)} onOpenChange={(o) => !o && setDetailLoan(null)}>
        <DialogContent
          title={lang === 'te' ? 'రుణ ఖాతా పూర్తి వివరాలు' : 'Loan Account Details'}
          description={detailLoan ? `${detailLoan.loanNumber} • ${detailLoan.lenderName}` : undefined}
          className="max-w-md"
        >
          {detailLoan && (() => {
            const sanc = decimalToPaise(detailLoan.sanctionedPrincipal);
            const out = decimalToPaise(detailLoan.outstandingPrincipal);
            const repaid = sanc > out ? sanc - out : 0n;
            return (
              <div className="space-y-4 text-[13px]">
                <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                    {t('member.outstandingPrincipal')}
                  </p>
                  <p className="mt-1 font-display text-[28px] font-extrabold text-brand-700 tabular-nums">
                    {formatCurrencyINR(detailLoan.outstandingPrincipal)}
                  </p>
                  <div className="mt-2 flex justify-center">
                    <StatusBadge status={detailLoan.status} />
                  </div>
                </div>

                <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-subtle text-[13px]">
                  <div className="flex justify-between gap-3 px-4 py-2.5">
                    <span className="text-ink-muted">
                      {lang === 'te' ? 'మంజూరు మొత్తం' : 'Sanctioned Principal'}
                    </span>
                    <span className="font-display font-bold text-ink-primary tabular-nums">
                      {formatCurrencyINR(detailLoan.sanctionedPrincipal)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3 px-4 py-2.5">
                    <span className="text-ink-muted">
                      {lang === 'te' ? 'చెల్లించిన అసలు' : 'Principal Repaid'}
                    </span>
                    <span className="font-display font-bold text-brand-700 tabular-nums">
                      {formatCurrencyINR(paiseToRupeesString(repaid))}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3 px-4 py-2.5">
                    <span className="text-ink-muted">
                      {lang === 'te' ? 'వడ్డీ బాకీ' : 'Accrued Interest Due'}
                    </span>
                    <span className="font-display font-bold text-ink-primary tabular-nums">
                      {formatCurrencyINR(detailLoan.outstandingInterest)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3 px-4 py-2.5">
                    <span className="text-ink-muted">
                      {lang === 'te' ? 'వడ్డీ రేటు / కాలవ్యవధి' : 'Interest Rate & Tenure'}
                    </span>
                    <span className="font-semibold text-ink-primary">
                      {detailLoan.annualInterestRate}% p.a. • {detailLoan.tenureMonths}{' '}
                      {lang === 'te' ? 'నెలలు' : 'months'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3 px-4 py-2.5">
                    <span className="text-ink-muted">
                      {lang === 'te' ? 'రుణ విభాగం' : 'Lender Category'}
                    </span>
                    <span className="font-semibold text-ink-primary">
                      {detailLoan.lenderCategory.replace(/_/g, ' ')}
                    </span>
                  </div>
                  {detailLoan.loanApplication?.purpose && (
                    <div className="flex justify-between gap-3 px-4 py-2.5">
                      <span className="text-ink-muted">
                        {lang === 'te' ? 'రుణ ఉద్దేశ్యం' : 'Loan Purpose'}
                      </span>
                      <span className="text-right font-semibold text-ink-primary">
                        {detailLoan.loanApplication.purpose}
                      </span>
                    </div>
                  )}
                </div>

                <p className="flex items-start gap-2 rounded-xl border border-line bg-surface p-3 text-[11.5px] text-ink-muted">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                  <span>
                    {lang === 'te'
                      ? 'అసలు మరియు వడ్డీ ఖాతాలు విడివిడిగా బ్యాంక్/సంఘ రికార్డుల ప్రకారం నిర్వహించబడతాయి.'
                      : 'Principal and interest are tracked in separated accounting balances sourced from your verified loan ledger.'}
                  </span>
                </p>

                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[44px] w-full rounded-full"
                  onClick={() => setDetailLoan(null)}
                >
                  {t('common.close', 'Close')}
                </Button>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
