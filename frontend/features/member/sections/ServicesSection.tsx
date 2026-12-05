'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Award,
  Bell,
  Calendar,
  ChevronRight,
  CreditCard,
  FileText,
  HelpCircle,
  Landmark,
  Lock,
  MessageSquareWarning,
  RefreshCw,
  Settings,
  ShoppingBag,
} from 'lucide-react';
import { useI18n, useNotifications, useOnlineStatus } from '@/hooks';
import type { MemberDashboardPayload } from '@/services';

interface ServiceTile {
  href: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  badgeTone?: 'alert' | 'neutral';
  toneClass: string;
}

export function ServicesSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const notifQuery = useNotifications();
  const unreadNotifs = notifQuery.data?.unreadCount ?? 0;

  const tiles: ServiceTile[] = [
    {
      href: '/member/loans',
      label: t('member.loans', 'Loans'),
      subtitle: lang === 'te' ? 'ఈఎంఐ షెడ్యూల్ & దరఖాస్తులు' : 'Active loans & EMI schedules',
      icon: Landmark,
      badge: data.summary.activeLoansCount > 0 ? data.summary.activeLoansCount : undefined,
      toneClass: 'bg-brand-50 text-brand-700 border border-brand-200/70',
    },
    {
      href: '/member/payments',
      label: t('member.payments', 'Payments'),
      subtitle: lang === 'te' ? 'యూపీఐ & బ్యాంక్ రసీదులు' : 'UPI / bank references & status',
      icon: CreditCard,
      badge: data.recentPayments.length > 0 ? data.recentPayments.length : undefined,
      toneClass: 'bg-[#eef5f9] text-[#1e5b70] border border-[#d3e4ee]',
    },
    {
      href: '/member/meetings',
      label: t('member.meetings', 'Meetings'),
      subtitle: lang === 'te' ? 'హాజరు, తీర్మానాలు' : 'Calendar, attendance & minutes',
      icon: Calendar,
      badge: data.upcomingMeetings.length > 0 ? data.upcomingMeetings.length : undefined,
      toneClass: 'bg-saffron-50 text-saffron-600 border border-saffron-200/70',
    },
    {
      href: '/member/schemes',
      label: t('member.schemes', 'Schemes'),
      subtitle: lang === 'te' ? 'ప్రభుత్వ పథకాలు & దరఖాస్తులు' : 'Welfare eligibility & status',
      icon: FileText,
      badge: data.schemeApplications.length > 0 ? data.schemeApplications.length : undefined,
      toneClass: 'bg-brand-100/70 text-brand-700 border border-brand-200/70',
    },
    {
      href: '/member/business',
      label: t('member.business', 'Business'),
      subtitle: lang === 'te' ? 'జీవనోపాధి & స్టాక్' : 'SHG livelihoods & products',
      icon: ShoppingBag,
      toneClass: 'bg-saffron-50 text-saffron-700 border border-saffron-200/70',
    },
    {
      href: '/member/training',
      label: t('member.training', 'Training'),
      subtitle: lang === 'te' ? 'కోర్సులు & సర్టిఫికెట్లు' : 'Skill modules & certificates',
      icon: Award,
      badge: data.trainingEnrollments.length > 0 ? data.trainingEnrollments.length : undefined,
      toneClass: 'bg-[#f3efe6] text-ink-primary border border-line',
    },
    {
      href: '/member/grievances',
      label: t('member.grievances', 'Grievances'),
      subtitle: lang === 'te' ? 'సహాయ టికెట్ నమోదు' : 'Tickets & issue tracking',
      icon: MessageSquareWarning,
      badge: data.grievances.length > 0 ? data.grievances.length : undefined,
      badgeTone: 'alert',
      toneClass: 'bg-rose-50 text-rose-700 border border-rose-200/70',
    },
    {
      href: '/member/notifications',
      label: t('member.notifications', 'Notifications'),
      subtitle: lang === 'te' ? 'ఈఎంఐ రిమైండర్లు' : 'EMI & group reminders',
      icon: Bell,
      badge: unreadNotifs > 0 ? unreadNotifs : undefined,
      badgeTone: 'alert',
      toneClass: 'bg-[#f2eee5] text-ink-primary border border-line',
    },
  ];

  const utilityLinks = [
    {
      href: '/member/privacy',
      label: lang === 'te' ? 'గోప్యత & సమ్మతి' : 'DPDP Privacy Controls',
      icon: Lock,
    },
    {
      href: '/member/settings',
      label: lang === 'te' ? 'యాప్ ప్రాధాన్యతలు' : 'App Preferences & PWA',
      icon: Settings,
    },
    {
      href: '/member/help',
      label: lang === 'te' ? 'మార్గదర్శి & సహాయం' : 'Member Guide & FAQs',
      icon: HelpCircle,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Clean Light Service Header matching 18-services.png */}
      <div className="rounded-2xl border border-brand-100 bg-surface p-4 shadow-xs">
        <div
          aria-hidden="true"
          className="mb-2.5 h-[3px] w-16 rounded-full bg-gradient-to-r from-[#075B46] to-[#D99A38]"
        />
        <h1 className="font-display text-[20px] font-extrabold tracking-tight text-ink-primary sm:text-[23px]">
          {t('member.servicesTitle', 'Member Services & Directory')}
        </h1>
        <p className="mt-0.5 text-[12.5px] leading-snug text-ink-secondary">
          {t('member.servicesDesc')}
        </p>
      </div>

      {notifQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/75 px-4 py-2.5 text-[12px] text-rose-800"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
            {!online
              ? lang === 'te'
                ? 'ఆఫ్‌లైన్ మోడ్: తాజా సూచనల సంఖ్య నవీకరించబడలేదు.'
                : 'Offline mode: notification counts reflect last cached state.'
              : lang === 'te'
                ? 'తాజా సూచనల సంఖ్య లోడ్ కాలేదు.'
                : 'Could not refresh live notification counts.'}
          </span>
          <button
            type="button"
            onClick={() => void notifQuery.refetch()}
            className="inline-flex min-h-[44px] items-center gap-1 font-bold text-rose-900 underline"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {t('common.retry', 'Retry')}
          </button>
        </div>
      )}

      {/* 2-Column Tactile Service Cards (Single Active Language, Crisp Spacing) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group relative flex min-h-[118px] flex-col items-center justify-center rounded-2xl border border-line bg-surface p-4 text-center shadow-card transition-all hover:border-brand-300 hover:shadow-elevated active:scale-[0.98]"
            >
              {item.badge !== undefined && (
                <span
                  className={
                    item.badgeTone === 'alert'
                      ? 'absolute right-2.5 top-2.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white shadow-xs'
                      : 'absolute right-2.5 top-2.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full border border-brand-200 bg-brand-50 px-1.5 text-[10px] font-bold text-brand-700'
                  }
                >
                  {item.badge}
                </span>
              )}
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.toneClass}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-2.5 font-display text-[14.5px] font-bold text-ink-primary">
                {item.label}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink-muted">
                {item.subtitle}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Account Preferences, Privacy & Support Shortcut List */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-[12.5px] font-bold uppercase tracking-wider text-ink-muted">
          {lang === 'te' ? 'సభ్యురాలి సహాయం & సెట్టింగ్స్' : 'Account Controls & Guide'}
        </h2>
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          {utilityLinks.map((u) => {
            const Icon = u.icon;
            return (
              <Link
                key={u.href}
                href={u.href}
                className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-subtle"
              >
                <span className="flex items-center gap-3 font-display text-[14px] font-bold text-ink-primary">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-200/70 bg-brand-50 text-brand-700">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {u.label}
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
