'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Building2,
  ChevronRight,
  Download,
  Globe,
  HelpCircle,
  Landmark,
  Lock,
  LogOut,
  Phone,
  RefreshCw,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useAuth, useI18n, useMemberDetail, useOnlineStatus } from '@/hooks';
import { authService } from '@/services/auth.service';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import type { MemberDashboardPayload } from '@/services';
import { usePwaInstall } from '../components/usePwaInstall';

export function ProfileSection({ data }: { data: MemberDashboardPayload }) {
  const router = useRouter();
  const { logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const online = useOnlineStatus();
  const { canInstall, isStandalone, promptInstall } = usePwaInstall();

  const { member, shg } = data;
  const memberProfileQuery = useMemberDetail(member.id);

  const displayName = lang === 'te' && member.fullNameTe ? member.fullNameTe : member.fullName;
  const shgDisplayName = lang === 'te' && shg?.nameTe ? shg.nameTe : shg?.name || '—';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  const switchLang = (next: 'en' | 'te') => {
    setLang(next);
    if (online) {
      authService.updateLanguage(next).catch(() => undefined);
    }
  };

  const bankAccounts = memberProfileQuery.data?.bankAccounts || [];
  const primaryBank = bankAccounts[0] || null;
  const consents = memberProfileQuery.data?.consents || [];
  const profileLoading = memberProfileQuery.isLoading && !memberProfileQuery.data;
  const profileError = memberProfileQuery.isError;

  const subLinks = [
    {
      href: '/member/privacy',
      label: t('member.privacy', 'Privacy & DPDP'),
      desc: profileLoading
        ? lang === 'te'
          ? 'సమ్మతి వివరాలు లోడ్ అవుతున్నాయి...'
          : 'Loading consent records...'
        : profileError && !memberProfileQuery.data
          ? lang === 'te'
            ? 'వివరాలు తెరవడానికి నొక్కండి'
            : 'Tap to view & retry DPDP consent details'
          : lang === 'te'
            ? `${consents.length} సమ్మతి రికార్డులు`
            : `${consents.length} active DPDP consent record(s)`,
      icon: Lock,
    },
    {
      href: '/member/settings',
      label: t('member.settings', 'App Settings'),
      desc:
        lang === 'te'
          ? 'భాష, ఆఫ్‌లైన్ మోడ్ & PWA స్థితి'
          : 'Language, offline safety & PWA install status',
      icon: Settings,
    },
    {
      href: '/member/help',
      label: t('member.help', 'Help & Support'),
      desc:
        lang === 'te'
          ? 'తరచుగా అడిగే ప్రశ్నలు & సహాయం'
          : 'Member FAQs & grievance escalation',
      icon: HelpCircle,
    },
    {
      href: '/member/settings#about',
      label: lang === 'te' ? 'ఇందిరామిత్ర గురించి' : 'About IndiraMitra',
      desc:
        lang === 'te'
          ? 'వెర్షన్ 1.0 • స్వయం సహాయక సంఘాల డిజిటల్ పాస్‌బుక్'
          : 'v1.0.0 • SHG Digital Governance & Passbook PWA',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Centered Identity Header Card matching Boards 1 & 2 */}
      <Card className="overflow-hidden rounded-2xl shadow-card">
        <CardContent className="p-5">
          <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
            <div className="flex flex-col items-center gap-3 sm:flex-row">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-700 font-display text-[20px] font-extrabold text-white shadow-xs ring-4 ring-brand-50">
                {initials || 'M'}
              </div>
              <div>
                <h1 className="font-display text-[21px] font-extrabold tracking-tight text-ink-primary">
                  {displayName}
                </h1>
                <p className="font-mono text-[12px] text-ink-muted">
                  {member.systemMemberCode} • {t('member.portalLabel')}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:mt-0">
              <StatusBadge status={member.verificationStatus} />
              <StatusBadge status={member.membershipStatus} />
            </div>
          </div>

          {/* Structured Key-Value Identity, Masked Phone, Masked Bank, Consent Summary */}
          <div className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-subtle/50 text-[13px]">
            <div className="flex items-start justify-between gap-3 px-4 py-3">
              <span className="flex shrink-0 items-center gap-2 whitespace-nowrap text-ink-muted">
                <Building2 className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                {t('member.myShg', 'SHG Group')}
              </span>
              <span className="min-w-0 text-right font-semibold leading-snug text-ink-primary">
                {shgDisplayName}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="flex min-w-0 items-center gap-2 text-ink-muted">
                <Phone className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <span className="leading-snug">{t('member.maskedPhone')}</span>
              </span>
              <span className="shrink-0 font-mono font-semibold text-ink-primary">
                {member.phoneMasked}
              </span>
            </div>

            <div className="flex items-start justify-between gap-3 px-4 py-3">
              <span className="flex min-w-0 flex-1 items-center gap-2 text-ink-muted">
                <Landmark className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <span className="leading-snug">{t('member.maskedBank')}</span>
              </span>
              {profileLoading ? (
                <div className="flex flex-col items-end gap-1.5" aria-label={t('common.loading')}>
                  <div className="h-4 w-36 animate-pulse rounded bg-surface-muted" />
                  <div className="h-3.5 w-24 animate-pulse rounded bg-brand-50" />
                </div>
              ) : profileError && !memberProfileQuery.data ? (
                <span className="text-right text-[12px] font-semibold text-rose-700">
                  {lang === 'te' ? 'లోడ్ కాలేదు' : 'Unavailable'}
                </span>
              ) : primaryBank ? (
                <div className="max-w-[54%] shrink-0 text-right">
                  <p className="font-semibold leading-snug text-ink-primary">
                    {primaryBank.bankName}
                  </p>
                  <p className="font-mono text-[12px] font-semibold text-brand-800">
                    {primaryBank.accountMasked}
                  </p>
                </div>
              ) : (
                <span className="font-mono font-semibold text-ink-primary">—</span>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="flex min-w-0 items-center gap-2 text-ink-muted">
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <span className="leading-snug">{t('member.dpdpConsent')}</span>
              </span>
              {profileLoading ? (
                <div className="h-6 w-20 animate-pulse rounded-full bg-brand-50" />
              ) : profileError && !memberProfileQuery.data ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void memberProfileQuery.refetch()}
                  className="min-h-[44px] rounded-xl border-rose-200 bg-white px-3 text-[12px] text-rose-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('common.retry', 'Retry')}
                </Button>
              ) : (
                <StatusBadge
                  status={consents.length > 0 ? 'VERIFIED' : 'PENDING'}
                  className="shrink-0"
                  label={
                    consents.length > 0
                      ? lang === 'te'
                        ? 'సమ్మతి ఉంది'
                        : 'Consented'
                      : lang === 'te'
                        ? 'సమీక్ష'
                        : 'Review'
                  }
                />
              )}
            </div>

            {profileError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 bg-rose-50/70 px-4 py-2.5 text-[12px] text-rose-800"
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-700" aria-hidden="true" />
                  {!online
                    ? lang === 'te'
                      ? 'ఆఫ్‌లైన్: బ్యాంక్ & సమ్మతి వివరాలు నవీకరించబడలేదు.'
                      : 'Offline: Bank and consent details could not be refreshed.'
                    : (memberProfileQuery.error as Error)?.message ||
                      (lang === 'te'
                        ? 'ప్రొఫైల్ వివరాలు లోడ్ కాలేదు.'
                        : 'Failed to load bank and DPDP details.')}
                </span>
                <button
                  type="button"
                  onClick={() => void memberProfileQuery.refetch()}
                  className="inline-flex min-h-[44px] items-center gap-1 font-bold text-rose-900 underline"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('common.retry', 'Retry')}
                </button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Active Language Selector Card */}
      <Card className="rounded-2xl shadow-card">
        <CardContent className="flex items-center justify-between gap-3 p-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Globe className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-[14.5px] font-bold text-ink-primary">
                {t('member.languagePref')}
              </p>
              <p className="text-[12px] leading-snug text-ink-muted">
                {lang === 'te' ? 'యాప్ భాష' : 'App language'}
              </p>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-1 rounded-full border border-line bg-surface-subtle p-1">
            <button
              type="button"
              onClick={() => switchLang('en')}
              className={cn(
                'min-h-[44px] rounded-full px-3.5 text-[12.5px] font-bold transition-colors',
                lang === 'en' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
              )}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => switchLang('te')}
              className={cn(
                'min-h-[44px] rounded-full px-3.5 text-[12.5px] font-bold transition-colors',
                lang === 'te' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
              )}
            >
              తెలుగు
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Support, Privacy & Settings Sub-Views (X, Y, Z) */}
      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        {subLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-subtle"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-ink-primary">{item.label}</p>
                  <p className="truncate text-[12px] text-ink-muted">{item.desc}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
            </Link>
          );
        })}
      </div>

      {/* PWA Install & Logout */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        {canInstall && !isStandalone && (
          <Button
            type="button"
            variant="outline"
            className="min-h-[48px] flex-1 rounded-2xl border-brand-200 bg-brand-50/50 text-brand-800 hover:bg-brand-100"
            onClick={() => void promptInstall()}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {t('member.installApp')}
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          className="min-h-[48px] flex-1 rounded-2xl border-rose-200 bg-rose-50/80 text-[14px] font-semibold text-rose-700 hover:bg-rose-100"
          onClick={async () => {
            await logout();
            router.push('/login');
          }}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {t('common.logout', 'Sign out')}
        </Button>
      </div>
    </div>
  );
}
