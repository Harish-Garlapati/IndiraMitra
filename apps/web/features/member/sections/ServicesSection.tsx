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
  Landmark,
  MessageSquareWarning,
  ShoppingBag,
} from 'lucide-react';
import { useI18n, useNotifications } from '@/hooks';
import type { MemberDashboardPayload } from '@/services';

interface ServiceTile {
  href: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  toneClass: string;
}

export function ServicesSection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const notifQuery = useNotifications();
  const unreadNotifs = notifQuery.data?.unreadCount ?? 0;

  const groups: { title: string; items: ServiceTile[] }[] = [
    {
      title: lang === 'te' ? 'ఆర్థిక సేవలు' : 'Financial Services',
      items: [
        {
          href: '/member/loans',
          label: t('member.loans', 'Loans'),
          subtitle:
            lang === 'te'
              ? 'రుణ ఖాతాలు, ఈఎంఐ షెడ్యూల్ & దరఖాస్తులు'
              : 'Active loans, EMI schedule & applications',
          icon: Landmark,
          badge: data.summary.activeLoansCount > 0 ? data.summary.activeLoansCount : undefined,
          toneClass: 'bg-emerald-50 text-brand-700',
        },
        {
          href: '/member/payments',
          label: t('member.payments', 'Payments'),
          subtitle:
            lang === 'te'
              ? 'యూపీఐ / బ్యాంక్ చెల్లింపులు & రిఫరెన్సులు'
              : 'Digital payment references & verification status',
          icon: CreditCard,
          badge: data.recentPayments.length > 0 ? data.recentPayments.length : undefined,
          toneClass: 'bg-teal-50 text-teal-700',
        },
      ],
    },
    {
      title: lang === 'te' ? 'సంఘం, పథకాలు & ఉపాధి' : 'Group, Welfare & Livelihoods',
      items: [
        {
          href: '/member/meetings',
          label: t('member.meetings', 'Meetings'),
          subtitle:
            lang === 'te'
              ? 'సంఘ సమావేశాలు, హాజరు & తీర్మానాలు'
              : 'SHG calendar, attendance & resolutions',
          icon: Calendar,
          badge: data.upcomingMeetings.length > 0 ? data.upcomingMeetings.length : undefined,
          toneClass: 'bg-sky-50 text-sky-700',
        },
        {
          href: '/member/schemes',
          label: t('member.schemes', 'Schemes'),
          subtitle:
            lang === 'te'
              ? 'ప్రభుత్వ పథకాలు & దరఖాస్తు స్థితి'
              : 'Welfare directory & consent-based tracking',
          icon: FileText,
          badge: data.schemeApplications.length > 0 ? data.schemeApplications.length : undefined,
          toneClass: 'bg-emerald-50 text-emerald-700',
        },
        {
          href: '/member/business',
          label: t('member.business', 'Business'),
          subtitle:
            lang === 'te'
              ? 'సంఘ వ్యాపారాలు, స్టాక్ & లాభనష్టాలు'
              : 'SHG enterprise products & P&L',
          icon: ShoppingBag,
          toneClass: 'bg-amber-50 text-amber-700',
        },
        {
          href: '/member/training',
          label: t('member.training', 'Training'),
          subtitle:
            lang === 'te'
              ? 'నైపుణ్య శిక్షణ & సర్టిఫికెట్లు'
              : 'Skill courses & certificates',
          icon: Award,
          badge: data.trainingEnrollments.length > 0 ? data.trainingEnrollments.length : undefined,
          toneClass: 'bg-indigo-50 text-indigo-700',
        },
      ],
    },
    {
      title: lang === 'te' ? 'సహాయం & సూచనలు' : 'Support & Alerts',
      items: [
        {
          href: '/member/grievances',
          label: t('member.grievances', 'Grievances'),
          subtitle:
            lang === 'te'
              ? 'ఫిర్యాదులు నమోదు చేయండి & స్థితి చూడండి'
              : 'Raise support tickets & track resolution',
          icon: MessageSquareWarning,
          badge: data.grievances.length > 0 ? data.grievances.length : undefined,
          toneClass: 'bg-rose-50 text-rose-700',
        },
        {
          href: '/member/notifications',
          label: t('member.notifications', 'Notifications'),
          subtitle:
            lang === 'te'
              ? 'ఈఎంఐ రిమైండర్లు & సంఘ ప్రకటనలు'
              : 'EMI reminders & group notices',
          icon: Bell,
          badge: unreadNotifs > 0 ? unreadNotifs : undefined,
          toneClass: 'bg-slate-100 text-ink-primary',
        },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-brand-800 to-brand-700 p-5 text-white shadow-card">
        <h1 className="text-[20px] font-bold tracking-tight sm:text-[22px]">
          {t('member.servicesTitle', 'Member Services & Directory')}
        </h1>
        <p className="mt-1 text-[13px] leading-relaxed text-emerald-100/90">
          {t('member.servicesDesc')}
        </p>
      </div>

      {groups.map((grp) => (
        <section key={grp.title} className="space-y-3">
          <h2 className="px-1 text-[13px] font-semibold uppercase tracking-wider text-ink-muted">
            {grp.title}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {grp.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card transition-all hover:border-brand-300 hover:shadow-elevated active:scale-[0.99]"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${item.toneClass}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-ink-primary">{item.label}</p>
                      <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-ink-muted">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.badge !== undefined && (
                      <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-brand-50 px-2 text-[11px] font-bold text-brand-800">
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight
                      className="h-5 w-5 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-700"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
