'use client';

import React from 'react';
import Link from 'next/link';
import {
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
  Settings,
  ShoppingBag,
} from 'lucide-react';
import { useI18n, useNotifications } from '@/hooks';
import type { MemberDashboardPayload } from '@/services';

interface ServiceTile {
  href: string;
  label: string;
  secondaryLabel: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  badgeTone?: 'alert' | 'neutral';
  toneClass: string;
}

export function ServicesSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const notifQuery = useNotifications();
  const unreadNotifs = notifQuery.data?.unreadCount ?? 0;

  const tiles: ServiceTile[] = [
    {
      href: '/member/loans',
      label: t('member.loans', 'Loans'),
      secondaryLabel: lang === 'en' ? 'రుణాలు' : 'Loans',
      subtitle:
        lang === 'te' ? 'ఈఎంఐ షెడ్యూల్ & దరఖాస్తులు' : 'Active loans & EMI schedules',
      icon: Landmark,
      badge: data.summary.activeLoansCount > 0 ? data.summary.activeLoansCount : undefined,
      toneClass: 'bg-brand-50 text-brand-700',
    },
    {
      href: '/member/payments',
      label: t('member.payments', 'Payments'),
      secondaryLabel: lang === 'en' ? 'చెల్లింపులు' : 'Payments',
      subtitle:
        lang === 'te' ? 'యూపీఐ & బ్యాంక్ రసీదులు' : 'UPI / bank references & status',
      icon: CreditCard,
      badge: data.recentPayments.length > 0 ? data.recentPayments.length : undefined,
      toneClass: 'bg-sky-50 text-sky-600',
    },
    {
      href: '/member/meetings',
      label: t('member.meetings', 'Meetings'),
      secondaryLabel: lang === 'en' ? 'సమావేశాలు' : 'Meetings',
      subtitle: lang === 'te' ? 'హాజరు, తీర్మానాలు' : 'Calendar, attendance & minutes',
      icon: Calendar,
      badge: data.upcomingMeetings.length > 0 ? data.upcomingMeetings.length : undefined,
      toneClass: 'bg-purple-50 text-purple-700',
    },
    {
      href: '/member/schemes',
      label: t('member.schemes', 'Schemes'),
      secondaryLabel: lang === 'en' ? 'పథకాలు' : 'Schemes',
      subtitle: lang === 'te' ? 'ప్రభుత్వ పథకాలు & దరఖాస్తులు' : 'Welfare eligibility & status',
      icon: FileText,
      badge: data.schemeApplications.length > 0 ? data.schemeApplications.length : undefined,
      toneClass: 'bg-emerald-50 text-emerald-700',
    },
    {
      href: '/member/business',
      label: t('member.business', 'Business'),
      secondaryLabel: lang === 'en' ? 'వ్యాపారం' : 'Business',
      subtitle: lang === 'te' ? 'జీవనోపాధి & స్టాక్' : 'SHG livelihoods & products',
      icon: ShoppingBag,
      toneClass: 'bg-saffron-50 text-saffron-700',
    },
    {
      href: '/member/training',
      label: t('member.training', 'Training'),
      secondaryLabel: lang === 'en' ? 'శిక్షణ' : 'Training',
      subtitle: lang === 'te' ? 'కోర్సులు & సర్టిఫికెట్లు' : 'Skill modules & certificates',
      icon: Award,
      badge: data.trainingEnrollments.length > 0 ? data.trainingEnrollments.length : undefined,
      toneClass: 'bg-indigo-50 text-indigo-700',
    },
    {
      href: '/member/grievances',
      label: t('member.grievances', 'Grievances'),
      secondaryLabel: lang === 'en' ? 'ఫిర్యాదులు' : 'Grievances',
      subtitle: lang === 'te' ? 'సహాయ టికెట్ నమోదు' : 'Tickets & issue tracking',
      icon: MessageSquareWarning,
      badge: data.grievances.length > 0 ? data.grievances.length : undefined,
      badgeTone: 'alert',
      toneClass: 'bg-rose-50 text-rose-700',
    },
    {
      href: '/member/notifications',
      label: t('member.notifications', 'Notifications'),
      secondaryLabel: lang === 'en' ? 'సూచనలు' : 'Notifications',
      subtitle: lang === 'te' ? 'ఈఎంఐ రిమైండర్లు' : 'EMI & group reminders',
      icon: Bell,
      badge: unreadNotifs > 0 ? unreadNotifs : undefined,
      badgeTone: 'alert',
      toneClass: 'bg-slate-100 text-ink-primary',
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
    <div className="space-y-6">
      <div className="rounded-2xl border border-brand-200/80 bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 p-5 text-white shadow-card">
        <h1 className="text-[20px] font-bold tracking-tight sm:text-[22px]">
          {t('member.servicesTitle', 'Member Services & Directory')}
        </h1>
        <p className="mt-1 text-[13px] leading-relaxed text-brand-100">{t('member.servicesDesc')}</p>
      </div>

      {/* 2-Column Tactile Service Cards (matching Board 1 & Board 2) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group relative flex min-h-[124px] flex-col items-center justify-center rounded-2xl border border-line bg-surface p-4 text-center shadow-card transition-all hover:border-brand-300 hover:shadow-elevated active:scale-[0.98]"
            >
              {item.badge !== undefined && (
                <span
                  className={
                    item.badgeTone === 'alert'
                      ? 'absolute right-2.5 top-2.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white shadow-xs'
                      : 'absolute right-2.5 top-2.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full border border-brand-200 bg-brand-50 px-1.5 text-[10px] font-bold text-brand-800'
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
              <p className="mt-2.5 text-[14px] font-bold text-ink-primary">{item.label}</p>
              <p className="text-[11px] font-medium text-brand-700">{item.secondaryLabel}</p>
              <p className="mt-0.5 hidden text-[11px] text-ink-muted sm:block">{item.subtitle}</p>
            </Link>
          );
        })}
      </div>

      {/* Member App Support, Preferences & Privacy Shortcut List */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-[12.5px] font-semibold uppercase tracking-wider text-ink-muted">
          {lang === 'te' ? 'సభ్యురాలి సహాయం & సెట్టింగ్స్' : 'Account Controls & Guide'}
        </h2>
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
          {utilityLinks.map((u) => {
            const Icon = u.icon;
            return (
              <Link
                key={u.href}
                href={u.href}
                className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-subtle"
              >
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-ink-primary">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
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
