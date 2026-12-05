'use client';

import React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronRight,
  Download,
  Globe,
  HelpCircle,
  Lock,
  MessageSquareWarning,
  ShieldCheck,
  Smartphone,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useI18n, useMemberDetail, useOnlineStatus } from '@/hooks';
import { authService } from '@/services/auth.service';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/badge';
import { ErrorState, LoadingState } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';
import { usePwaInstall } from '../components/usePwaInstall';
import { HelpSupportIllustration } from '../components/SakhiIllustrations';

export function PrivacySection({ data }: { data: MemberDashboardPayload }) {
  const { lang, t } = useI18n();
  const online = useOnlineStatus();
  const detailQuery = useMemberDetail(data.member.id);
  const consents = detailQuery.data?.consents || [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
          {t('member.privacy', 'Privacy & DPDP Consent')}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-ink-muted">
          {lang === 'te'
            ? 'మీ వ్యక్తిగత డేటా రక్షణ, బ్యాంక్ మాస్కింగ్ మరియు సమ్మతి రికార్డులు.'
            : 'Personal data protection controls, masked bank identifiers, and active consent logs.'}
        </p>
      </div>

      <Card className="rounded-2xl border-brand-200/80 bg-brand-50/70 shadow-card">
        <CardContent className="flex items-start gap-3 p-4 text-[13px] text-brand-900">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              {lang === 'te' ? 'DPDP డేటా భద్రత హామీ' : 'DPDP Act Privacy Safeguards Active'}
            </p>
            <p className="mt-0.5 text-ink-secondary">
              {lang === 'te'
                ? 'ఆధార్ మరియు పూర్తి బ్యాంక్ ఖాతా నంబర్లు ఎల్లప్పుడూ మాస్క్ చేయబడతాయి. సభ్యుల ఆర్థిక ఖాతా ఎంట్రీలు రీడ్-ఓన్లీ.'
                : 'Aadhaar identifiers and full bank account numbers are masked in API responses. Savings passbook records are strictly read-only.'}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-[15px]">
            <Lock className="h-4 w-4 text-brand-700" aria-hidden="true" />
            {t('member.dpdpConsent', 'DPDP Privacy Consents')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-[13px]">
          {detailQuery.isLoading ? (
            <LoadingState />
          ) : detailQuery.isError && !detailQuery.data ? (
            <ErrorState
              isOffline={!online}
              message={(detailQuery.error as Error)?.message || 'Failed to load consent records'}
              onRetry={() => void detailQuery.refetch()}
            />
          ) : consents.length === 0 ? (
            <p className="rounded-xl border border-line bg-surface-subtle p-3.5 text-ink-muted">
              {lang === 'te'
                ? 'ప్రస్తుతం నమోదైన సమ్మతి రికార్డులు లేవు.'
                : 'No formal consent records returned for this profile.'}
            </p>
          ) : (
            consents.map((c) => (
              <div
                key={c.publicId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200/70 bg-brand-50/50 p-3.5"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-ink-primary">{c.consentType.replace(/_/g, ' ')}</p>
                    <p className="font-mono text-[11px] text-ink-muted">ID: {c.publicId}</p>
                  </div>
                </div>
                <StatusBadge status="ACTIVE" label={c.policyVersion} />
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function SettingsSection() {
  const { lang, setLang, t } = useI18n();
  const online = useOnlineStatus();
  const { canInstall, isStandalone, promptInstall } = usePwaInstall();

  const switchLanguage = (next: 'en' | 'te') => {
    setLang(next);
    if (online) {
      authService.updateLanguage(next).catch(() => undefined);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[24px]">
          {t('member.settings', 'App Settings')}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-ink-muted">
          {lang === 'te'
            ? 'భాష, మొబైల్ యాప్ ఇన్‌స్టాలేషన్ మరియు ఆఫ్‌లైన్ స్థితి.'
            : 'Customize app language, home-screen installation, and offline availability.'}
        </p>
      </div>

      <Card className="rounded-2xl shadow-card">
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Globe className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-[14.5px] font-bold text-ink-primary">
                  {t('member.languagePref')}
                </p>
                <p className="text-[12px] text-ink-muted">
                  {lang === 'te' ? 'సక్రియ భాషను ఎంచుకోండి' : 'Choose active interface language'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-full border border-line bg-surface-subtle p-1">
              <button
                type="button"
                onClick={() => switchLanguage('en')}
                className={cn(
                  'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-colors',
                  lang === 'en' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
                )}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => switchLanguage('te')}
                className={cn(
                  'min-h-[44px] rounded-full px-4 text-[13px] font-bold transition-colors',
                  lang === 'te' ? 'bg-brand-700 text-white shadow-xs' : 'text-ink-secondary',
                )}
              >
                తెలుగు
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-subtle text-brand-700">
                {online ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5 text-amber-700" />}
              </div>
              <div>
                <p className="text-[14px] font-semibold text-ink-primary">
                  {lang === 'te' ? 'నెట్‌వర్క్ స్థితి' : 'Connection & Offline Safety'}
                </p>
                <p className="text-[12px] text-ink-muted">
                  {online
                    ? lang === 'te'
                      ? 'ఆన్‌లైన్ • ప్రత్యక్ష డేటా అందుబాటులో ఉంది'
                      : 'Online • Live read-only passbook synced'
                    : lang === 'te'
                      ? 'ఆఫ్‌లైన్ • లావాదేవీలు పంపబడవు'
                      : 'Offline • Viewing safe cached shell only'}
                </p>
              </div>
            </div>
            <StatusBadge
              status={online ? 'ACTIVE' : 'PENDING'}
              label={
                online
                  ? lang === 'te'
                    ? 'ఆన్‌లైన్'
                    : 'Online'
                  : lang === 'te'
                    ? 'ఆఫ్‌లైన్'
                    : 'Offline'
              }
            />
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Smartphone className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-ink-primary">IndiraMitra Mobile PWA</p>
                <p className="text-[12px] text-ink-muted">
                  {isStandalone
                    ? lang === 'te'
                      ? 'యాప్ మోడ్‌లో నడుస్తోంది'
                      : 'Running in installed standalone mode'
                    : lang === 'te'
                      ? 'మొబైల్ హోమ్ స్క్రీన్‌కు జోడించవచ్చు'
                      : 'Installable Android Progressive Web App'}
                </p>
              </div>
            </div>
            {canInstall && !isStandalone && (
              <Button className="min-h-[44px] rounded-xl" onClick={() => void promptInstall()}>
                <Download className="h-4 w-4" />
                {t('member.installApp')}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* About IndiraMitra Metadata Card (Screen 31 Extension) */}
      <Card id="about" className="scroll-mt-20 rounded-2xl shadow-card">
        <CardContent className="space-y-2 p-4 text-[12.5px] sm:p-5">
          <p className="font-display text-[14.5px] font-bold text-ink-primary">
            {lang === 'te' ? 'ఇందిరామిత్ర గురించి' : 'About IndiraMitra'}
          </p>
          <p className="leading-relaxed text-ink-secondary">
            {lang === 'te'
              ? 'స్వయం సహాయక సంఘాల కోసం రూపొందించిన మొబైల్-మొదటి పొదుపు, రుణం మరియు సంఘ పాలన వేదిక.'
              : 'Mobile-first SHG digital governance, verified savings passbook, and EMI repayment companion.'}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 font-mono text-[11px] text-ink-muted">
            <span>Version 1.0 (PWA)</span>
            <span>Prototype • DPDP Privacy Ready</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function HelpSection() {
  const { lang, t } = useI18n();

  const faqs = [
    {
      q: lang === 'te' ? 'నా పొదుపు ఎంట్రీ ఎప్పుడు ధృవీకరించబడుతుంది?' : 'When is a pending deposit marked Verified?',
      a:
        lang === 'te'
          ? 'ఫీల్డ్ ఆఫీసర్ లేదా కోశాధికారి సేకరించిన తర్వాత ధృవీకరణ పూర్తవుతుంది. మీ రసీదు కోడ్ పాస్‌బుక్‌లో చూపబడుతుంది.'
          : 'Deposits entered via UPI or collection batches move from Pending to Verified once confirmed by your SHG office bearer or reconciliation run.',
    },
    {
      q: lang === 'te' ? 'పాస్‌వర్డ్ మర్చిపోతే ఏమి చేయాలి?' : 'How do I reset a forgotten password?',
      a:
        lang === 'te'
          ? 'భద్రతా కారణాల దృష్ట్యా మీ సంఘ అధ్యక్షురాలు, ఫీల్డ్ ఆఫీసర్ లేదా మండల అడ్మిన్‌ను సంప్రదించండి.'
          : 'Contact your assigned Field Officer, SHG Secretary, or District Admin to issue an authorized password reset.',
    },
    {
      q: lang === 'te' ? 'పొదుపు లేదా ఈఎంఐలో తేడా ఉంటే?' : 'What if an amount looks incorrect?',
      a:
        lang === 'te'
          ? 'మీ లావాదేవీ నంబర్‌తో క్రింద ఉన్న ఫిర్యాదుల విభాగంలో టికెట్ నమోదు చేయండి.'
          : 'Savings ledger rows are immutable for safety. Use Grievances below with the Transaction Number to request review.',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-4">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-ink-primary sm:text-[22px]">
            {t('member.help', 'Help & Support')}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-ink-secondary">
            {lang === 'te'
              ? 'సభ్యురాలి మార్గదర్శిని & సహాయ కేంద్రాలు'
              : 'Guided answers for passbook, EMIs, and SHG support.'}
          </p>
        </div>
        <HelpSupportIllustration className="h-14 w-16" />
      </div>

      <div className="space-y-2.5">
        {faqs.map((item) => (
          <Card key={item.q} className="rounded-2xl shadow-xs">
            <CardContent className="p-4 text-[13px]">
              <p className="flex items-start gap-2 font-semibold text-ink-primary">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <span>{item.q}</span>
              </p>
              <p className="mt-1.5 pl-6 leading-relaxed text-ink-secondary">{item.a}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Link
        href="/member/grievances"
        className="flex min-h-[60px] items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-surface p-4 shadow-card transition-colors hover:border-brand-400"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <MessageSquareWarning className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[14px] font-semibold text-ink-primary">
              {lang === 'te' ? 'సహాయ టికెట్ నమోదు చేయండి' : 'Need formal correction or help?'}
            </p>
            <p className="text-[12px] text-ink-muted">
              {lang === 'te' ? 'ఫిర్యాదుల విభాగానికి వెళ్లండి' : 'Open Grievances & Support Tickets'}
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-ink-muted" aria-hidden="true" />
      </Link>
    </div>
  );
}
