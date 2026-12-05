'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Banknote,
  Calendar,
  ChevronRight,
  CreditCard,
  Download,
  Landmark,
  MapPin,
  ShieldCheck,
  Users,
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
import { GoldCoinsSproutIllustration, ShgCommunityEmblem } from '../components/SakhiIllustrations';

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
      .slice(0, 4);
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
      tone: 'bg-brand-50 text-brand-700 border-brand-200/70',
    },
    {
      href: '/member/loans',
      label: t('member.loans', 'Loans'),
      icon: Landmark,
      tone: 'bg-saffron-50 text-saffron-600 border-saffron-200/80',
    },
    {
      href: '/member/payments',
      label: t('member.payments', 'Payments'),
      icon: CreditCard,
      tone: 'bg-[#eef5fc] text-[#1e5b70] border-[#d3e4f4]',
    },
    {
      href: '/member/meetings',
      label: t('member.meetings', 'Meetings'),
      icon: Calendar,
      tone: 'bg-[#fdeff2] text-[#a13651] border-[#f7d7df]',
    },
  ];

  const isMonthlyPaid = savingsStats.currentMonthPaise > 0n;
  const displayMonthAmount = isMonthlyPaid
    ? paiseToRupeesString(savingsStats.currentMonthPaise)
    : shg?.monthlySavingsTarget || '0.00';

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Warm Human Greeting Row & Clickable SHG Identity Pill */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/member/profile"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-700 font-display text-[16px] font-extrabold text-white shadow-xs transition-transform active:scale-95"
              aria-label={t('member.profile', 'Profile')}
            >
              {initials || 'M'}
            </Link>
            <div className="min-w-0">
              <p className="text-[12.5px] font-medium text-ink-secondary">
                {t('member.greeting', 'Namaskaram,')}
              </p>
              <h1 className="truncate font-display text-[20px] font-extrabold leading-tight tracking-tight text-ink-primary sm:text-[22px]">
                {displayName}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <StatusBadge status={member.verificationStatus} />
            {canInstall && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 text-[12px] font-semibold text-brand-700 transition-colors hover:bg-brand-100"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {t('member.installApp')}
              </button>
            )}
          </div>
        </div>

        <Link
          href="/member/shg"
          className="flex min-h-[48px] items-center justify-between gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-2 shadow-card transition-colors hover:border-brand-300"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-saffron-50 text-saffron-600">
              <Users className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-bold text-ink-primary">{shgDisplayName}</p>
              {shg?.groupCode && (
                <p className="truncate font-mono text-[10.5px] text-ink-muted">
                  {shg.groupCode} • {shg.village?.name || shg.ulb?.name || shg.district?.name || 'SHG'}
                </p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="hidden rounded-full bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-medium text-ink-muted sm:inline">
              {member.systemMemberCode}
            </span>
            <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          </div>
        </Link>
      </section>

      {/* 2. Signature Forest Vault Hero + Dual Monthly/Loan Summary Cards */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Hero Total Savings Vault (matching 06-home.png) */}
        <Card className="relative min-w-0 overflow-hidden rounded-2xl border-brand-800/15 bg-gradient-to-br from-[#075B46] via-[#0A7358] to-[#10A981] text-white shadow-elevated lg:col-span-7">
          <div
            aria-hidden="true"
            className="h-[2.5px] w-full bg-gradient-to-r from-[#D99A38] via-[#E8B968]/40 to-transparent"
          />
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-100">
                  {t('member.accumulatedSavings', 'Accumulated Savings')}
                </p>
                <p className="mt-0.5 text-[13px] font-semibold text-white/95">
                  {t('member.savingsOverview', 'My Total Savings')}
                </p>
                <p className="mt-1.5 font-display text-[33px] font-extrabold leading-none tracking-tight tabular-nums sm:text-[38px]">
                  {formatCurrencyINR(summary.totalSavings)}
                </p>
                <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-brand-50">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#7DE0B8]" aria-hidden="true" />
                  <span>{t('member.verifiedBalance')}</span>
                </div>
              </div>
              <GoldCoinsSproutIllustration className="h-20 w-20 sm:h-24 sm:w-24" />
            </div>

            <Link
              href="/member/savings"
              className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/15 px-3 py-2 text-[11.5px] transition-colors hover:bg-white/20"
            >
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5">
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <span className="text-brand-100">
                    {lang === 'te' ? 'ధృవీకరించినవి:' : 'Verified:'}
                  </span>
                  <strong className="font-display font-bold text-white tabular-nums">
                    {formatCurrencyINR(paiseToRupeesString(savingsStats.verifiedAvailablePaise))}
                  </strong>
                </span>
                <span className="hidden h-3 w-px shrink-0 bg-white/25 sm:inline-block" aria-hidden="true" />
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <span className="text-brand-100">
                    {lang === 'te' ? 'పెండింగ్:' : 'Pending:'}
                  </span>
                  <strong className="font-display font-bold text-saffron-100 tabular-nums">
                    {formatCurrencyINR(paiseToRupeesString(savingsStats.pendingDepositsPaise))}
                  </strong>
                </span>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        {/* Compact 2-Column Split Summary Cards (360px safe!) */}
        <div className="flex min-w-0 flex-col justify-between gap-2.5 lg:col-span-5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="font-display text-[14px] font-bold text-ink-primary">
              {t('member.thisMonthStatus', "This Month's Payment Status")}
            </h2>
            <span className="text-[11px] font-medium text-ink-muted">
              {formatDateShort(new Date().toISOString())}
            </span>
          </div>

          <div className="grid flex-1 grid-cols-2 gap-2.5">
            <Link
              href="/member/savings"
              className="flex min-h-[120px] flex-col justify-between gap-2 rounded-2xl border border-line bg-surface p-3.5 shadow-card transition-all hover:border-brand-300 active:scale-[0.99]"
            >
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-saffron-200 bg-saffron-50 text-saffron-600">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="min-w-0 text-[12px] font-semibold leading-tight text-ink-secondary">
                  {lang === 'te' ? 'నెలవారీ పొదుపు' : 'Monthly Deposit'}
                </span>
              </div>
              <div>
                <p className="font-display text-[20px] font-extrabold leading-tight text-ink-primary tabular-nums">
                  {formatCurrencyINR(displayMonthAmount)}
                </p>
                <div className="mt-1.5">
                  <StatusBadge
                    status={isMonthlyPaid ? 'PAID' : 'PENDING'}
                    label={
                      isMonthlyPaid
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
            </Link>

            <Link
              href="/member/loans"
              className="flex min-h-[120px] flex-col justify-between gap-2 rounded-2xl border border-line bg-surface p-3.5 shadow-card transition-all hover:border-brand-300 active:scale-[0.99]"
            >
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand-200 bg-brand-50 text-brand-700">
                  <Landmark className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="min-w-0 text-[12px] font-semibold leading-tight text-ink-secondary">
                  {lang === 'te' ? 'నా రుణ నిల్వ' : 'Loan Balance'}
                </span>
              </div>
              <div>
                <p className="font-display text-[20px] font-extrabold leading-tight text-ink-primary tabular-nums">
                  {formatCurrencyINR(outstandingPrincipalDisplay)}
                </p>
                <div className="mt-1.5">
                  {summary.nextEmi ? (
                    <span className="inline-flex items-center rounded-full border border-saffron-200 bg-saffron-50 px-2.5 py-0.5 text-[11px] font-bold text-saffron-700">
                      {lang === 'te' ? 'తదుపరి' : 'Next EMI'}{' '}
                      {formatCurrencyINR(summary.nextEmi.totalDue)}
                    </span>
                  ) : (
                    <StatusBadge
                      status="PAID"
                      label={lang === 'te' ? 'బాకీ లేదు' : 'No Active Loan'}
                    />
                  )}
                </div>
              </div>
            </Link>
          </div>

          {loanMetrics.overdueLoans.length > 0 && (
            <Link
              href="/member/loans"
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-800"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'te'
                  ? `${loanMetrics.overdueLoans.length} గడువు దాటిన రుణం ఉంది`
                  : `${loanMetrics.overdueLoans.length} overdue loan account requires attention`}
              </span>
            </Link>
          )}
        </div>
      </div>

      {/* 3. Quick Actions (4 Tactile 84px Tiles, Single Language) */}
      <section className="space-y-2.5">
        <h2 className="px-0.5 font-display text-[15.5px] font-bold text-ink-primary">
          {t('member.quickActions')}
        </h2>
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.href}
                href={qa.href}
                className="flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface p-2.5 text-center shadow-card transition-all hover:border-brand-300 active:scale-95"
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

      {/* 4. Upcoming Meeting Banner Strip + SHG / Activity Grid */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-5">
          {/* Next Meeting Teaser (Board 3 Warm Highlight Strip) */}
          <Link
            href="/member/meetings"
            className="flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border border-saffron-200 bg-saffron-50/75 px-4 py-3 shadow-card transition-colors hover:bg-saffron-50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-saffron-200 bg-surface text-saffron-600 shadow-2xs">
                <Calendar className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-[13.5px] font-bold text-ink-primary">
                  {t('member.meetingSchedule')}
                </p>
                <p className="truncate text-[12px] text-ink-secondary">
                  {nextMeeting
                    ? `${formatDateShort(nextMeeting.scheduledAt)} • ${nextMeeting.venue}`
                    : lang === 'te'
                      ? 'త్వరలో సమావేశ షెడ్యూల్ అప్‌డేట్ అవుతుంది'
                      : 'No upcoming scheduled meeting'}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-saffron-700" aria-hidden="true" />
          </Link>

          {/* Compact SHG Group Summary */}
          {shg && (
            <Card className="min-w-0 overflow-hidden rounded-2xl shadow-card">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="min-w-0 truncate font-display text-[15px] font-bold text-ink-primary">
                    {t('member.shgSummary')}
                  </h2>
                  <Link
                    href="/member/shg"
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-0.5 text-[12.5px] font-semibold text-brand-700 hover:underline"
                  >
                    {t('common.viewAll')}
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>

                <Link
                  href="/member/shg"
                  className="flex min-h-[64px] items-center justify-between gap-2.5 rounded-xl border border-line bg-surface-subtle p-3 transition-colors hover:border-brand-300"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <ShgCommunityEmblem className="h-11 w-11 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-bold text-ink-primary">
                        {shgDisplayName}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-secondary">
                        <MapPin className="h-3 w-3 shrink-0 text-brand-700" aria-hidden="true" />
                        <span className="truncate">
                          {shg.village?.name || shg.ulb?.name || '—'}, {shg.mandal?.name || '—'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={shg.verificationStatus} className="shrink-0" />
                </Link>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Recent Activity Passbook Card */}
        <Card className="min-w-0 overflow-hidden rounded-2xl shadow-card lg:col-span-7">
          <CardContent className="p-4 sm:p-5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2 className="min-w-0 truncate font-display text-[16px] font-bold text-ink-primary">
                {t('member.recentActivity')}
              </h2>
              <Link
                href="/member/savings"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-0.5 text-[13px] font-semibold text-brand-700 hover:underline"
              >
                {t('common.viewAll')}
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {activityItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line bg-surface-subtle px-4 py-6 text-center text-[13px] text-ink-muted">
                {lang === 'te' ? 'ఇటీవలి లావాదేవీలు లేవు.' : 'No recent member activity recorded.'}
              </p>
            ) : (
              <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {activityItems.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="flex min-h-[64px] items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-subtle"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-canvas font-display text-[15px] font-extrabold ${
                          item.positive ? 'text-brand-700' : 'text-saffron-600'
                        }`}
                      >
                        ₹
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-bold text-ink-primary">
                          {item.title}
                        </p>
                        <p className="truncate text-[12px] text-ink-muted">
                          {formatDateShort(item.date)} • {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`font-display text-[15.5px] font-extrabold tabular-nums ${
                          item.positive ? 'text-brand-700' : 'text-rose-700'
                        }`}
                      >
                        {item.positive ? '+' : ''}
                        {formatCurrencyINR(item.amount)}
                      </p>
                      <div className="mt-0.5 flex justify-end">
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-3 sm:hidden">
              <Link href="/member/services" className="block">
                <Button variant="outline" className="min-h-[46px] w-full rounded-xl">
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
