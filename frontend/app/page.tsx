'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Banknote,
  CalendarCheck,
  Download,
  Globe,
  Landmark,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { usePwaInstall } from '@/features/member/components/usePwaInstall';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const { canInstall, promptInstall } = usePwaInstall();

  useEffect(() => {
    if (loading || !user) return;
    if (user.roles.includes('FIELD_OFFICER') || user.roles.includes('CRP')) {
      router.replace('/field');
    } else if (
      user.roles.some((r) =>
        ['SHG_MEMBER', 'SHG_PRESIDENT', 'SHG_SECRETARY', 'SHG_TREASURER'].includes(r),
      )
    ) {
      router.replace('/member');
    } else {
      void logout();
    }
  }, [loading, user, router, logout]);

  const featureTiles = [
    {
      title: lang === 'te' ? 'డిజిటల్ పాస్‌బుక్' : 'Savings Passbook',
      desc: lang === 'te' ? 'ప్రతి నెల పొదుపు & నిల్వ' : 'Monthly ledger & receipts',
      icon: Banknote,
      tone: 'bg-emerald-50 text-brand-700',
    },
    {
      title: lang === 'te' ? 'రుణాలు & ఈఎంఐ' : 'Loans & EMI',
      desc: lang === 'te' ? 'అసలు, వడ్డీ & వాయిదా తేదీలు' : 'Principal, interest & due dates',
      icon: Landmark,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      title: lang === 'te' ? 'చెల్లింపు రసీదులు' : 'Payment Receipts',
      desc: lang === 'te' ? 'యూపీఐ & నగదు ధృవీకరణ' : 'Verified digital records',
      icon: Receipt,
      tone: 'bg-teal-50 text-teal-700',
    },
    {
      title: lang === 'te' ? 'సమావేశాలు & పథకాలు' : 'Meetings & Schemes',
      desc: lang === 'te' ? 'హాజరు, పథకాలు & ఫీల్డ్ సింక్' : 'SHG updates & field sync',
      icon: CalendarCheck,
      tone: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <div className="min-h-screen bg-canvas">
      <div className="border-b border-amber-200/80 bg-amber-50/90 px-3 py-1.5 text-center text-[10.5px] font-medium text-amber-900 sm:text-[11px]">
        <ShieldAlert className="mr-1 inline h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
        <span className="sm:hidden">{t('demo.bannerCompact')}</span>
        <span className="hidden sm:inline">{t('demo.banner')}</span>
      </div>

      <div className="mx-auto flex min-h-[calc(100vh-29px)] w-full max-w-md flex-col bg-surface shadow-card sm:my-6 sm:min-h-0 sm:overflow-hidden sm:rounded-3xl sm:border sm:border-line">
        {/* Top Mobile App Header */}
        <div className="bg-gradient-to-br from-brand-800 via-brand-700 to-teal-700 px-5 pb-8 pt-5 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-[13px] font-bold text-white ring-1 ring-white/25">
                SS
              </div>
              <div>
                <p className="text-[16px] font-bold leading-tight tracking-tight">
                  {t('app.name', 'SakhiSetu')}
                </p>
                <p className="text-[11px] font-medium text-emerald-100/90">
                  {lang === 'te' ? 'మహిళా స్వయం సహాయక యాప్' : 'SHG Member & Field App'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'te' : 'en')}
              aria-label="Switch Language"
              className="inline-flex h-10 min-w-[44px] items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 text-[12px] font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25 active:scale-95"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'en' ? 'తెలుగు' : 'English'}</span>
            </button>
          </div>

          <div className="mt-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-emerald-50 ring-1 ring-white/20">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              {t('member.slogan')}
            </span>
            <h1 className="mt-3.5 text-[24px] font-bold leading-snug tracking-tight">
              {lang === 'te'
                ? 'మీ సంఘం పొదుపు, రుణాలు & రసీదులు మీ చేతిలో'
                : 'Your SHG Savings, Loans & Passbook in Your Pocket'}
            </h1>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-emerald-50/90">
              {t('member.welcomeAppDesc')}
            </p>
          </div>
        </div>

        {/* Rounded Mobile App Body Sheet */}
        <div className="-mt-4 flex-1 space-y-5 rounded-t-3xl bg-surface px-5 pb-6 pt-6">
          <div className="space-y-2.5">
            <Link href="/login" className="block">
              <Button size="lg" className="min-h-[48px] w-full rounded-2xl text-[15px] font-semibold">
                {lang === 'te' ? 'సైన్ ఇన్ చేయండి (Sign In)' : 'Sign In to SakhiSetu'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>

            {canInstall && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => void promptInstall()}
                className="min-h-[46px] w-full rounded-2xl border-brand-200 text-brand-800 hover:bg-brand-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {t('member.installApp')}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {featureTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <div
                  key={tile.title}
                  className="rounded-2xl border border-line bg-surface-subtle/60 p-3.5"
                >
                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tile.tone}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="mt-2.5 text-[13px] font-semibold text-ink-primary">{tile.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-ink-muted">{tile.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-line bg-surface-subtle px-4 py-3 text-[11.5px] leading-relaxed text-ink-secondary">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
              <span>
                {lang === 'te'
                  ? 'మీ ఆర్థిక మరియు వ్యక్తిగత వివరాలు సమ్మతి-ఆధారిత భద్రతతో సంరక్షించబడతాయి. కేవలం నమూనా డెమో వాతావరణం.'
                  : 'Consent-protected member savings & loan records with masked bank details. Synthetic demo dataset prototype.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
