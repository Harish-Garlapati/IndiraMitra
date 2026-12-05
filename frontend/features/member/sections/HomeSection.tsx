'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Building2,
  Calendar,
  ChevronRight,
  CreditCard,
  Download,
  Landmark,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { useI18n, useLoans, useMemberPassbook } from '@/hooks';
import { formatCurrencyINR, formatDateShort } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import type { MemberDashboardPayload } from '@/services';
import {
  computeLoanMetrics,
  computeSavingsBreakdown,
  paiseToRupeesString,
} from '../lib/member-metrics';
import { usePwaInstall } from '../components/usePwaInstall';
import {
  GoldCoinsIllustration,
  PiggyBankIllustration,
  ShgCommunityEmblem,
} from '../components/SakhiIllustrations';

export function HomeSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const { member, shg, summary } = data;
  const passbookQuery = useMemberPassbook(member.id);
  const loansQuery = useLoans();
  const { canInstall, promptInstall } = usePwaInstall();

  const displayName = lang === 'te' && member.fullNameTe ? member.fullNameTe : member.fullName;
  const shgDisplayName = lang === 'te' && shg?.nameTe ? shg.nameTe : shg?.name || '—';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  const savingsStats = useMemo(() => {
    const txs = passbookQuery.data?.transactions || data.recentSavingsTx || [];
    const bal = passbookQuery.data?.account?.currentBalance ?? summary.totalSavings;
    return computeSavingsBreakdown(bal, txs);
  }, [passbookQuery.data, data.recentSavingsTx, summary.totalSavings]);

  const memberLoans = useMemo(
    () => (loansQuery.data || []).filter((l) => l.memberId === member.id),
    [loansQuery.data, member.id],
  );
  const loanMetrics = useMemo(() => computeLoanMetrics(memberLoans), [memberLoans]);

  const activityItems = useMemo(() => {
    const savFeed = (data.recentSavingsTx || []).map((tx) => ({
      id: `sav-${tx.id}`,
      date: tx.transactionDate,
      title:
        tx.transactionType === 'REVERSAL'
          ? lang === 'te'
            ? 'పొదుపు రద్దు'
            : 'Savings Reversal'
          : lang === 'te'
            ? 'పొదుపు జమ'
            : 'Savings Deposit',
      subtitle: `${tx.paymentMethod} • ${tx.transactionNumber}`,
      amount: tx.amount,
      positive: Number(tx.amount) >= 0,
      status: tx.verificationStatus,
      href: '/member/savings',
    }));

    const payFeed = (data.recentPayments || []).map((pay) => ({
      id: `pay-${pay.id}`,
      date: pay.createdAt,
      title:
        pay.purposeType === 'LOAN_REPAYMENT'
          ? lang === 'te'
            ? 'రుణ చెల్లింపు'
            : 'Loan Repayment'
          : lang === 'te'
            ? 'డిజిటల్ చెల్లింపు'
            : 'Digital Payment',
      subtitle: `${pay.paymentMethod} • ${pay.paymentNumber}`,
      amount: pay.amount,
      positive: true,
      status: pay.paymentStatus,
      href: '/member/payments',
    }));

    return [...savFeed, ...payFeed]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [data.recentSavingsTx, data.recentPayments, lang]);

  const nextMeeting = data.upcomingMeetings[0] || null;
  const outstandingPrincipalDisplay =
    memberLoans.length > 0
      ? paiseToRupeesString(loanMetrics.outstandingPrincipalPaise)
      : summary.outstandingLoanBalance;

  const quickActions = [
    {
      href: '/member/savings',
      label: t('member.savings', 'Savings'),
      icon: Banknote,
      tone: 'bg-brand-50 text-brand-700 border-brand-100',
    },
    {
      href: '/member/loans',
      label: t('member.loans', 'Loans'),
      icon: Landmark,
      tone: 'bg-saffron-50 text-saffron-700 border-saffron-200/70',
    },
    {
      href: '/member/payments',
      label: t('member.payments', 'Payments'),
      icon: CreditCard,
      tone: 'bg-sky-50 text-sky-600 border-sky-200/70',
    },
    {
      href: '/member/meetings',
      label: t('member.meetings', 'Meetings'),
      icon: Calendar,
      tone: 'bg-brand-100/70 text-brand-800 border-brand-200/70',
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* A. Fintech Greeting Header + Clickable SHG Pill Chip */}
      <section className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/member/profile"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-700 text-[15px] font-bold text-white shadow-xs ring-4 ring-brand-50 transition-transform active:scale-95"
              aria-label={t('member.profile', 'Profile')}
            >
              {initials || 'M'}
            </Link>
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-ink-muted">
                {t('member.greeting', 'Namaskaram,')}
              </p>
              <h1 className="truncate text-[19px] font-bold leading-snug tracking-tight text-ink-primary sm:text-[21px]">
                {displayName}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            <StatusBadge status={member.verificationStatus} />
            {canInstall && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2.5 text-[11px] font-semibold text-brand-800 transition-colors hover:bg-brand-100"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {t('member.installApp')}
              </button>
            )}
          </div>
        </div>

        {/* Clickable SHG Affiliation Pill Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/member/shg"
            className="inline-flex min-h-[38px] max-w-full items-center gap-2 rounded-full border border-brand-200/80 bg-brand-50 px-3.5 py-1.5 text-[12.5px] font-semibold text-brand-800 transition-colors hover:bg-brand-100"
          >
            <Building2 className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
            <span className="truncate">{shgDisplayName}</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
          </Link>

          <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-mono text-[11px] font-medium text-ink-muted">
            {member.systemMemberCode}
          </span>
        </div>
      </section>

      {/* B & C. Primary Savings Hero + Loan Card Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* B. Deep Emerald Savings Hero Card */}
        <Card className="overflow-hidden rounded-2xl border-brand-800/15 bg-gradient-to-br from-brand-800 via-brand-700 to-brand-500 text-white shadow-elevated">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-100">
                  {t('member.accumulatedSavings', 'Accumulated Savings')}
                </p>
                <p className="mt-0.5 text-[13px] font-medium text-white/90">
                  {t('member.savingsOverview', 'My Total Savings')}
                </p>
                <p className="mt-1.5 font-mono text-[32px] font-bold leading-none tracking-tight tabular-nums sm:text-[36px]">
                  {formatCurrencyINR(summary.totalSavings)}
                </p>
              </div>
              <PiggyBankIllustration className="h-16 w-16 sm:h-[72px] sm:w-[72px]" />
            </div>

            <Link
              href="/member/savings"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/15 px-3.5 py-2.5 text-[12px] backdrop-blur-xs transition-colors hover:bg-white/20"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  <span className="text-brand-100">{t('member.verifiedBalance')}:</span>{' '}
                  <strong className="font-mono font-bold text-white tabular-nums">
                    {formatCurrencyINR(paiseToRupeesString(savingsStats.verifiedAvailablePaise))}
                  </strong>
                </span>
                <span>
                  <span className="text-brand-100">{t('member.pendingBalance')}:</span>{' '}
                  <strong className="font-mono font-bold text-saffron-200 tabular-nums">
                    {formatCurrencyINR(paiseToRupeesString(savingsStats.pendingDepositsPaise))}
                  </strong>
                </span>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
            </Link>

            <div className="flex items-center justify-between gap-2 text-[11.5px] text-brand-100">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-brand-200" aria-hidden="true" />
                {savingsStats.depositsCount} {lang === 'te' ? 'పొదుపు ఎంట్రీలు' : 'passbook entries'}
              </span>
              <Link
                href="/member/savings"
                className="inline-flex items-center gap-1 font-semibold text-white hover:underline"
              >
                {t('member.viewSavings')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* C. My Loan (Outstanding) + This Month's Payment Status Card */}
        <Card className="overflow-hidden rounded-2xl border-line bg-surface shadow-card">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t('member.loanOverview', 'My Loan (Outstanding)')}
                </p>
                <p className="mt-1 font-mono text-[28px] font-bold tracking-tight text-ink-primary tabular-nums sm:text-[32px]">
                  {formatCurrencyINR(outstandingPrincipalDisplay)}
                </p>
                <p className="mt-0.5 text-[11.5px] text-ink-muted">
                  {summary.activeLoansCount > 0
                    ? `${summary.activeLoansCount} ${lang === 'te' ? 'యాక్టివ్ రుణం' : 'active loan(s)'}`
                    : t('member.noEmiDue')}
                </p>
              </div>
              <GoldCoinsIllustration className="h-14 w-14" />
            </div>

            {memberLoans.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-line bg-surface-subtle p-3">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-ink-secondary">
                    {t('member.repaymentProgress')}
                  </span>
                  <span className="font-mono font-bold text-brand-800">
                    {loanMetrics.repaymentProgressPct}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-brand-700 transition-all duration-300"
                    style={{ width: `${loanMetrics.repaymentProgressPct}%` }}
                  />
                </div>
                {summary.nextEmi && (
                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-line/70 pt-2">
                    <span className="text-[12px] text-ink-secondary">
                      {t('member.nextEmi')} #{summary.nextEmi.installmentNumber} •{' '}
                      {formatDateShort(summary.nextEmi.dueDate)}
                    </span>
                    <span className="font-mono text-[13px] font-bold text-ink-primary tabular-nums">
                      {formatCurrencyINR(summary.nextEmi.totalDue)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {loanMetrics.overdueLoans.length > 0 && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-medium text-rose-800">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'te'
                    ? `${loanMetrics.overdueLoans.length} గడువు దాటిన రుణం ఉంది`
                    : `${loanMetrics.overdueLoans.length} overdue loan account requires attention`}
                </span>
              </div>
            )}

            {/* Compact This Month's Payment Status Strip */}
            <div className="rounded-xl border border-line bg-surface-subtle/80 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-ink-primary">
                  {t('member.thisMonthStatus', "This Month's Payment Status")}
                </span>
                <span className="font-mono text-[10.5px] text-ink-muted">
                  {formatDateShort(new Date().toISOString())}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/member/savings"
                  className="flex min-h-[48px] items-center justify-between gap-1.5 rounded-lg bg-surface px-2.5 py-2 shadow-2xs transition-colors hover:bg-brand-50/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[10.5px] font-medium text-ink-muted">
                      {lang === 'te' ? 'పొదుపు' : 'Monthly Savings'}
                    </p>
                    <p className="font-mono text-[13px] font-bold text-ink-primary tabular-nums">
                      {formatCurrencyINR(
                        savingsStats.currentMonthPaise > 0n
                          ? paiseToRupeesString(savingsStats.currentMonthPaise)
                          : shg?.monthlySavingsTarget || '0.00',
                      )}
                    </p>
                  </div>
                  <StatusBadge
                    status={savingsStats.currentMonthPaise > 0n ? 'PAID' : 'PENDING'}
                    label={
                      savingsStats.currentMonthPaise > 0n
                        ? lang === 'te'
                          ? 'చెల్లించారు'
                          : 'Paid'
                        : lang === 'te'
                          ? 'పెండింగ్'
                          : 'Pending'
                    }
                  />
                </Link>

                <Link
                  href="/member/loans"
                  className="flex min-h-[48px] items-center justify-between gap-1.5 rounded-lg bg-surface px-2.5 py-2 shadow-2xs transition-colors hover:bg-brand-50/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[10.5px] font-medium text-ink-muted">
                      {lang === 'te' ? 'రుణ ఈఎంఐ' : 'Loan EMI'}
                    </p>
                    <p className="font-mono text-[13px] font-bold text-ink-primary tabular-nums">
                      {summary.nextEmi
                        ? formatCurrencyINR(summary.nextEmi.totalDue)
                        : formatCurrencyINR('0.00')}
                    </p>
                  </div>
                  <StatusBadge
                    status={summary.nextEmi ? summary.nextEmi.status : 'PAID'}
                    label={
                      summary.nextEmi
                        ? summary.nextEmi.status === 'OVERDUE'
                          ? lang === 'te'
                            ? 'గడువు దాటింది'
                            : 'Overdue'
                          : lang === 'te'
                            ? 'పెండింగ్'
                            : 'Pending'
                        : lang === 'te'
                          ? 'బాకీ లేదు'
                          : 'No Due'
                    }
                  />
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* D. Quick Actions Grid (4 Crisp Android Tiles) */}
      <section className="space-y-2.5">
        <h2 className="px-0.5 text-[14px] font-semibold text-ink-primary">
          {t('member.quickActions')}
        </h2>
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.href}
                href={qa.href}
                className="flex min-h-[82px] flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface p-2.5 text-center shadow-xs transition-all hover:border-brand-300 hover:shadow-card active:scale-95"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border ${qa.tone}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="max-w-full truncate text-[12px] font-semibold text-ink-primary">
                  {qa.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* E & F. My SHG at a Glance + Recent Activity */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* F. My SHG at a Glance */}
        <Card className="rounded-2xl shadow-card lg:col-span-5">
          <CardContent className="space-y-3.5 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14px] font-bold text-ink-primary">
                {t('member.shgSummary')}
              </h2>
              <Link
                href="/member/shg"
                className="inline-flex min-h-[36px] items-center gap-0.5 text-[12px] font-semibold text-brand-700 hover:underline"
              >
                {t('common.viewAll')}
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {shg && (
              <Link
                href="/member/shg"
                className="flex items-center justify-between gap-3 rounded-xl border border-brand-200/70 bg-brand-50/50 p-3.5 transition-colors hover:bg-brand-50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <ShgCommunityEmblem className="h-12 w-12" />
                  <div className="min-w-0">
                    <p className="truncate text-[14.5px] font-bold text-ink-primary">
                      {shgDisplayName}
                    </p>
                    <p className="truncate font-mono text-[11px] text-ink-muted">
                      {shg.groupCode}
                    </p>
                    <p className="mt-1 flex items-center gap-1 truncate text-[11.5px] text-ink-secondary">
                      <MapPin className="h-3 w-3 shrink-0 text-brand-700" aria-hidden="true" />
                      {shg.village?.name || shg.ulb?.name || '—'}, {shg.mandal?.name || '—'}
                    </p>
                  </div>
                </div>
                <StatusBadge status={shg.verificationStatus} />
              </Link>
            )}

            <div className="rounded-xl border border-line bg-surface-subtle p-3 text-[12.5px]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {t('member.meetingSchedule')}
              </p>
              {nextMeeting ? (
                <Link
                  href="/member/meetings"
                  className="mt-1 flex items-center justify-between gap-2 font-medium text-ink-primary hover:text-brand-700"
                >
                  <span className="truncate">
                    {nextMeeting.title} • {formatDateShort(nextMeeting.scheduledAt)}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                </Link>
              ) : (
                <p className="mt-1 text-ink-secondary">
                  {lang === 'te'
                    ? 'త్వరలో సమావేశ షెడ్యూల్ అప్‌డేట్ అవుతుంది'
                    : 'No upcoming scheduled meeting'}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* E. Recent Activity Feed */}
        <Card className="rounded-2xl shadow-card lg:col-span-7">
          <CardContent className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-ink-primary">
                {t('member.recentActivity')}
              </h2>
              <Link
                href="/member/savings"
                className="inline-flex min-h-[36px] items-center gap-1 text-[12px] font-semibold text-brand-700 hover:underline"
              >
                {t('common.viewAll')}
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {activityItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line bg-surface-subtle px-4 py-6 text-center text-[13px] text-ink-muted">
                {lang === 'te' ? 'ఇటీవలి లావాదేవీలు లేవు.' : 'No recent member activity recorded.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {activityItems.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="flex min-h-[60px] items-center justify-between gap-3 rounded-xl border border-line bg-surface-subtle/60 px-3.5 py-2.5 transition-colors hover:border-brand-200 hover:bg-brand-50/30"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          item.positive ? 'bg-brand-50 text-brand-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        <Banknote className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-ink-primary">
                          {item.title}
                        </p>
                        <p className="truncate font-mono text-[11px] text-ink-muted">
                          {formatDateShort(item.date)} • {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`font-mono text-[14px] font-bold tabular-nums ${
                          item.positive ? 'text-brand-800' : 'text-rose-700'
                        }`}
                      >
                        {item.positive ? '+' : ''}
                        {formatCurrencyINR(item.amount)}
                      </p>
                      <StatusBadge status={item.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-3">
              <Link href="/member/services" className="block sm:hidden">
                <Button variant="outline" className="min-h-[44px] w-full rounded-xl">
                  {t('member.servicesTitle', 'Explore All Services')}
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
