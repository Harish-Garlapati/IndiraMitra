'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Bell,
  Building2,
  Calendar,
  ChevronRight,
  CreditCard,
  Download,
  Landmark,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { useI18n, useLoans, useMemberPassbook, useNotifications } from '@/hooks';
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

export function HomeSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const { member, shg, summary } = data;
  const passbookQuery = useMemberPassbook(member.id);
  const loansQuery = useLoans();
  const notifQuery = useNotifications();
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
  const unreadNotifs = notifQuery.data?.unreadCount ?? data.notifications.filter((n) => !n.isRead).length;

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
      .slice(0, 6);
  }, [data.recentSavingsTx, data.recentPayments, lang]);

  const nextMeeting = data.upcomingMeetings[0] || null;
  const outstandingPrincipalDisplay =
    memberLoans.length > 0
      ? paiseToRupeesString(loanMetrics.outstandingPrincipalPaise)
      : summary.outstandingLoanBalance;

  const quickActions = [
    {
      href: '/member/savings',
      label: t('member.viewSavings', 'View Savings'),
      icon: Banknote,
      tone: 'bg-emerald-50 text-brand-700',
    },
    {
      href: '/member/loans',
      label: t('member.viewLoans', 'View Loans'),
      icon: Landmark,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      href: '/member/payments',
      label: t('member.viewPayments', 'View Payments'),
      icon: CreditCard,
      tone: 'bg-teal-50 text-teal-700',
    },
    {
      href: '/member/meetings',
      label: t('member.viewMeetings', 'View Meetings'),
      icon: Calendar,
      tone: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <div className="space-y-5">
      {/* A. Welcome Header Banner */}
      <section className="rounded-2xl border border-emerald-800/15 bg-gradient-to-br from-brand-800 via-brand-700 to-teal-700 p-4 text-white shadow-card sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <Link
              href="/member/profile"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[16px] font-bold text-white ring-2 ring-white/25"
              aria-label={t('member.profile', 'Profile')}
            >
              {initials || 'M'}
            </Link>
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-emerald-100/90">
                {t('member.greeting', 'Namaskaram, Welcome')}
              </p>
              <h1 className="truncate text-[19px] font-bold leading-snug tracking-tight sm:text-[22px]">
                {displayName}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-emerald-100/85">
                <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono">
                  {member.systemMemberCode}
                </span>
                <span className="truncate">{shgDisplayName}</span>
              </div>
            </div>
          </div>

          <Link
            href="/member/notifications"
            aria-label={t('member.notifications', 'Notifications')}
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25 transition-colors hover:bg-white/25"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            {unreadNotifs > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-xs">
                {unreadNotifs}
              </span>
            )}
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={member.membershipStatus} />
            <StatusBadge status={member.verificationStatus} />
          </div>
          {canInstall && (
            <button
              type="button"
              onClick={() => void promptInstall()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[12px] font-semibold text-brand-800 shadow-xs transition-transform active:scale-95"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {t('member.installApp')}
            </button>
          )}
        </div>
      </section>

      {/* This Month's Payment Status (Chat 3 Screen 1 alignment, strictly API-derived) */}
      <Card className="rounded-2xl shadow-xs">
        <CardContent className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-[13.5px] font-semibold text-ink-primary">
              {t('member.thisMonthStatus', "This Month's Payment Status")}
            </h2>
            <span className="font-mono text-[11px] text-ink-muted">
              {formatDateShort(new Date().toISOString())}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Link
              href="/member/savings"
              className="flex min-h-[56px] items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle/80 px-3.5 py-2.5 transition-colors hover:bg-surface-subtle"
            >
              <div>
                <p className="text-[11.5px] font-medium text-ink-muted">
                  {t('member.monthlyContribution', 'Monthly Savings')}
                </p>
                <p className="mt-0.5 font-mono text-[15px] font-bold text-ink-primary tabular-nums">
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
              className="flex min-h-[56px] items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle/80 px-3.5 py-2.5 transition-colors hover:bg-surface-subtle"
            >
              <div>
                <p className="text-[11.5px] font-medium text-ink-muted">
                  {t('member.nextEmi', 'Loan EMI')}
                </p>
                <p className="mt-0.5 font-mono text-[15px] font-bold text-ink-primary tabular-nums">
                  {summary.nextEmi ? formatCurrencyINR(summary.nextEmi.totalDue) : formatCurrencyINR('0.00')}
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
        </CardContent>
      </Card>

      {/* B & C. Core Financial Cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* B. Savings Overview Card */}
        <Card className="overflow-hidden rounded-2xl border-emerald-200/80 shadow-card">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-brand-700">
                  {t('member.savingsOverview', 'Accumulated Savings')}
                </p>
                <p className="mt-1 font-mono text-[28px] font-bold tracking-tight text-ink-primary tabular-nums sm:text-[32px]">
                  {formatCurrencyINR(summary.totalSavings)}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Banknote className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-line bg-surface-subtle p-3">
              <div>
                <p className="text-[11px] font-medium text-ink-muted">
                  {t('member.verifiedBalance')}
                </p>
                <p className="mt-0.5 font-mono text-[14px] font-semibold text-emerald-800 tabular-nums">
                  {formatCurrencyINR(paiseToRupeesString(savingsStats.verifiedAvailablePaise))}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-ink-muted">
                  {t('member.pendingBalance')}
                </p>
                <p className="mt-0.5 font-mono text-[14px] font-semibold text-amber-700 tabular-nums">
                  {formatCurrencyINR(paiseToRupeesString(savingsStats.pendingDepositsPaise))}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-ink-muted">
                  {t('member.monthlyContribution')}
                </p>
                <p className="mt-0.5 font-mono text-[13px] font-semibold text-ink-primary tabular-nums">
                  {formatCurrencyINR(paiseToRupeesString(savingsStats.currentMonthPaise))}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-ink-muted">
                  {t('member.monthlyTarget')}
                </p>
                <p className="mt-0.5 font-mono text-[13px] font-semibold text-ink-primary tabular-nums">
                  {formatCurrencyINR(shg?.monthlySavingsTarget || '0.00')}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
                {savingsStats.depositsCount}{' '}
                {lang === 'te' ? 'పొదుపు ఎంట్రీలు' : 'passbook entries'}
              </span>
              <Link href="/member/savings">
                <Button size="sm" variant="outline" className="min-h-[40px] rounded-xl">
                  {t('member.viewSavings')}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* C. Loan Overview Card */}
        <Card className="overflow-hidden rounded-2xl shadow-card">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t('member.loanOverview')}
                </p>
                <p className="mt-1 font-mono text-[28px] font-bold tracking-tight text-ink-primary tabular-nums sm:text-[32px]">
                  {formatCurrencyINR(outstandingPrincipalDisplay)}
                </p>
                <p className="text-[11px] text-ink-muted">{t('member.outstandingPrincipal')}</p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <Landmark className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            {/* Repayment Progress Bar (strictly API-derived) */}
            <div className="space-y-1.5 rounded-xl border border-line bg-surface-subtle p-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium text-ink-secondary">
                  {t('member.repaymentProgress')}
                </span>
                <span className="font-mono font-semibold text-brand-800">
                  {loanMetrics.repaymentProgressPct}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-brand-700 transition-all duration-300"
                  style={{ width: `${loanMetrics.repaymentProgressPct}%` }}
                />
              </div>

              {summary.nextEmi ? (
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-line/70 pt-2.5">
                  <div>
                    <p className="text-[11px] font-medium text-ink-muted">
                      {t('member.nextEmi')} • #{summary.nextEmi.installmentNumber}
                    </p>
                    <p className="text-[13px] font-semibold text-ink-primary">
                      {formatCurrencyINR(summary.nextEmi.totalDue)}{' '}
                      <span className="font-normal text-ink-muted">
                        ({formatDateShort(summary.nextEmi.dueDate)})
                      </span>
                    </p>
                  </div>
                  <StatusBadge status={summary.nextEmi.status} />
                </div>
              ) : (
                <p className="mt-1 text-[12px] text-ink-muted">{t('member.noEmiDue')}</p>
              )}
            </div>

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

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[12px] font-medium text-ink-secondary">
                {summary.activeLoansCount}{' '}
                {lang === 'te' ? 'యాక్టివ్ రుణాలు' : 'active loans'}
              </span>
              <Link href="/member/loans">
                <Button size="sm" className="min-h-[40px] rounded-xl">
                  {t('member.viewLoans')}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* D. Quick Actions Grid */}
      <section className="space-y-2.5">
        <h2 className="px-0.5 text-[14px] font-semibold text-ink-primary">
          {t('member.quickActions')}
        </h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.href}
                href={qa.href}
                className="flex min-h-[76px] flex-col items-start justify-between rounded-2xl border border-line bg-surface p-3.5 shadow-xs transition-all hover:border-brand-300 hover:shadow-card active:scale-[0.98]"
              >
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${qa.tone}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="mt-2 text-[13px] font-semibold leading-snug text-ink-primary">
                  {qa.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* E & F. Recent Activity Feed + SHG Info */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* E. Recent Activity */}
        <Card className="rounded-2xl shadow-card lg:col-span-7">
          <CardContent className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-ink-primary">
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
                    className="flex min-h-[56px] items-center justify-between gap-3 rounded-xl border border-line bg-surface-subtle/60 px-3.5 py-2.5 transition-colors hover:bg-surface-subtle"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-ink-primary">
                        {item.title}
                      </p>
                      <p className="truncate font-mono text-[11px] text-ink-muted">
                        {formatDateShort(item.date)} • {item.subtitle}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`font-mono text-[14px] font-semibold tabular-nums ${
                          item.positive ? 'text-emerald-800' : 'text-rose-700'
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
          </CardContent>
        </Card>

        {/* F. My SHG Summary Card */}
        <Card className="rounded-2xl shadow-card lg:col-span-5">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t('member.shgSummary')}
                </p>
                <h2 className="mt-1 truncate text-[16px] font-bold text-ink-primary">
                  {shgDisplayName}
                </h2>
                <p className="font-mono text-[12px] text-ink-muted">{shg?.groupCode || '—'}</p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            {shg && (
              <div className="space-y-2.5 rounded-xl border border-line bg-surface-subtle p-3.5 text-[12.5px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">Group Status</span>
                  <StatusBadge status={shg.verificationStatus} />
                </div>
                <div className="flex items-center gap-2 text-ink-secondary">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
                  <span className="truncate">
                    {shg.village?.name || shg.ulb?.name || '—'}, {shg.mandal?.name || '—'},{' '}
                    {shg.district?.name || '—'}
                  </span>
                </div>
                <div className="border-t border-line/70 pt-2">
                  <p className="text-[11px] font-medium text-ink-muted">
                    {t('member.meetingSchedule')}
                  </p>
                  {nextMeeting ? (
                    <p className="mt-0.5 font-medium text-ink-primary">
                      {nextMeeting.title} • {formatDateShort(nextMeeting.scheduledAt)}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-ink-secondary">
                      {lang === 'te'
                        ? 'త్వరలో సమావేశ షెడ్యూల్ అప్‌డేట్ అవుతుంది'
                        : 'No upcoming scheduled meeting'}
                    </p>
                  )}
                </div>
              </div>
            )}

            <Link href="/member/shg" className="block">
              <Button variant="outline" className="min-h-[44px] w-full rounded-xl">
                {t('member.myShg')}
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
