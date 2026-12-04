'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Download,
  Globe,
  Landmark,
  Lock,
  LogOut,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useAuth, useI18n, useMemberDetail, useOnlineStatus } from '@/hooks';
import { authService } from '@/services/auth.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';
import { cn } from '@/lib/utils';
import { usePwaInstall } from '../components/usePwaInstall';

export function ProfileSection({ data }: { data: MemberDashboardPayload }) {
  const router = useRouter();
  const { user, logout } = useAuth();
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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
          {t('member.profileTitle', 'Member Profile & Privacy Controls')}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-ink-muted">
          {lang === 'te'
            ? 'గోప్యతా నియంత్రణలతో రక్షించబడిన సభ్యురాలి వివరాలు.'
            : 'Masked identity, bank linkage, DPDP privacy consents, and language preferences.'}
        </p>
      </div>

      {/* Profile Hero Header */}
      <Card className="overflow-hidden rounded-2xl border-emerald-800/15 bg-gradient-to-br from-brand-800 to-brand-700 text-white shadow-card">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[22px] font-bold text-white ring-2 ring-white/25">
              {initials || 'M'}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-[19px] font-bold tracking-tight sm:text-[21px]">
                {displayName}
              </h2>
              <p className="mt-0.5 font-mono text-[12.5px] text-emerald-100/90">
                {member.systemMemberCode}
                {user?.username ? ` • @${user.username}` : ''}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <StatusBadge status={member.membershipStatus} />
                <StatusBadge status={member.verificationStatus} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {memberProfileQuery.isLoading && <LoadingState />}

      <div className="grid gap-4 md:grid-cols-2">
        {/* SHG Membership & Masked Phone */}
        <Card className="rounded-2xl shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-[15px]">
              <Building2 className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {t('member.shgSummary')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-[13px]">
            <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
              <p className="text-[11px] font-medium text-ink-muted">SHG Group</p>
              <p className="mt-0.5 font-semibold text-ink-primary">{shgDisplayName}</p>
              <p className="font-mono text-[11.5px] text-ink-muted">{shg?.groupCode || '—'}</p>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-line bg-surface-subtle p-3.5">
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-brand-700" aria-hidden="true" />
                <span className="text-ink-muted">{t('member.maskedPhone')}</span>
              </div>
              <span className="font-mono font-semibold text-ink-primary">{member.phoneMasked}</span>
            </div>
            <p className="flex items-start gap-2 text-[11.5px] text-ink-muted">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
              <span>
                {lang === 'te'
                  ? 'ఆధార్ లేదా పూర్తి ఫోన్/బ్యాంక్ నంబర్లు ఎప్పుడూ ప్రదర్శించబడవు.'
                  : 'Privacy masking enforced: raw phone numbers, full bank accounts, and Aadhaar identifiers are never exposed.'}
              </span>
            </p>
          </CardContent>
        </Card>

        {/* Masked Bank Details & DPDP Consent */}
        <Card className="rounded-2xl shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-[15px]">
              <Landmark className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {t('member.maskedBank')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-[13px]">
            {(memberProfileQuery.data?.bankAccounts || []).length === 0 ? (
              <p className="rounded-xl border border-line bg-surface-subtle p-3 text-ink-muted">
                No masked bank linkage details returned.
              </p>
            ) : (
              (memberProfileQuery.data?.bankAccounts || []).map((b) => (
                <div
                  key={b.publicId || b.accountMasked}
                  className="rounded-xl border border-line bg-surface-subtle p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink-primary">{b.bankName}</span>
                    {b.linkageStatus && <StatusBadge status={b.linkageStatus} />}
                  </div>
                  <p className="mt-1 font-mono text-[12px] text-ink-secondary">
                    IFSC: {b.ifscCode} • A/C: <strong>{b.accountMasked}</strong>
                  </p>
                </div>
              ))
            )}

            <div className="space-y-2 border-t border-line pt-2">
              <p className="text-[12px] font-semibold text-ink-secondary">
                {t('member.dpdpConsent')}
              </p>
              {(memberProfileQuery.data?.consents || []).map((c) => (
                <div
                  key={c.publicId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3 py-2 text-[12px]"
                >
                  <span className="flex items-center gap-1.5 font-medium text-emerald-900">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                    {c.consentType}
                  </span>
                  <span className="font-mono text-[11px] text-emerald-800">{c.policyVersion}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Preferences, PWA Install & Logout */}
      <Card className="rounded-2xl shadow-card">
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Globe className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-ink-primary">
                  {t('member.languagePref')}
                </p>
                <p className="text-[12px] text-ink-muted">English / తెలుగు</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-line bg-surface-subtle p-1">
              <button
                type="button"
                onClick={() => switchLang('en')}
                className={cn(
                  'min-h-[42px] rounded-lg px-4 text-[13px] font-semibold transition-colors',
                  lang === 'en' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
                )}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => switchLang('te')}
                className={cn(
                  'min-h-[42px] rounded-lg px-4 text-[13px] font-semibold transition-colors',
                  lang === 'te' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
                )}
              >
                తెలుగు
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-line pt-4">
            {canInstall && !isStandalone && (
              <Button
                type="button"
                variant="outline"
                className="min-h-[48px] flex-1 rounded-xl"
                onClick={() => void promptInstall()}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {t('member.installApp')}
              </Button>
            )}

            <Button
              type="button"
              variant="destructive"
              className="min-h-[48px] flex-1 rounded-xl"
              onClick={async () => {
                await logout();
                router.push('/login');
              }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t('common.logout', 'Sign out')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
