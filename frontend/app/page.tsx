'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Check,
  Download,
  Globe,
  Languages,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { usePwaInstall } from '@/features/member/components/usePwaInstall';
import {
  GrowTogetherIllustration,
  OnboardingFinanceIllustration,
  OnboardingOneAppIllustration,
  SakhiLogoMark,
  SakhiWordmark,
  WelcomeCommunityIllustration,
} from '@/features/member/components/SakhiIllustrations';
import { Button } from '@/components/ui/button';

type OnboardingStage = 'splash' | 'welcome' | 'onboarding' | 'language';

export default function HomePage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const { canInstall, promptInstall } = usePwaInstall();

  const [stage, setStage] = useState<OnboardingStage>('welcome');
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const param = new URLSearchParams(window.location.search).get('stage');
    if (param === 'splash' || param === 'welcome' || param === 'onboarding' || param === 'language') {
      setStage(param);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
    }
  }, [stage, slideIndex]);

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

  const slides = [
    {
      title:
        lang === 'te' ? 'మీ సంఘ ఆర్థిక వ్యవహారాలను సులభంగా నిర్వహించండి' : 'Manage Your SHG Finances Easily',
      desc:
        lang === 'te'
          ? 'పొదుపు, రుణాలు, సమావేశాలు మరియు సంఘ కార్యకలాపాలన్నీ ఒకే చోట స్పష్టంగా చూడండి.'
          : 'Track savings, loans, meetings, and group activities clearly in one trusted place.',
      illustration: <OnboardingFinanceIllustration className="h-[198px]" />,
    },
    {
      title: lang === 'te' ? 'మీ సంఘానికి ఒకే యాప్' : 'One App for Your SHG',
      desc:
        lang === 'te'
          ? 'సమావేశాల వివరాలు, పొదుపు రసీదులు, పథకాలు మరియు వ్యాపార సమాచారం ఎప్పుడైనా పొందండి.'
          : 'Stay updated on receipts, meetings, welfare schemes, and livelihoods together.',
      illustration: <OnboardingOneAppIllustration className="h-[198px]" />,
    },
    {
      title: lang === 'te' ? 'సంఘంగా కలసి అభివృద్ధి చెందండి' : 'Grow Together as a Group',
      desc:
        lang === 'te'
          ? 'తక్కువ నెట్‌వర్క్ ప్రాంతాల్లో ఆఫ్‌లైన్ రీడ్ సౌకర్యం మరియు సమావేశ అలర్ట్‌లతో సురక్షిత అనుభవం.'
          : 'Built with safe offline read caching and timely EMI & meeting reminders.',
      illustration: <GrowTogetherIllustration className="h-[186px]" />,
      showPermissions: true,
    },
  ];

  const activeSlide = slides[slideIndex] || slides[0];

  const handleContinueFromLanguage = () => {
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-canvas">
      {/* Compact Prototype Disclosure */}
      <div className="border-b border-saffron-200 bg-saffron-50 px-3 py-1.5 text-center text-[10.5px] font-semibold text-saffron-700 sm:text-[11px]">
        <ShieldAlert className="mr-1 inline h-3 w-3 shrink-0 text-saffron-600" aria-hidden="true" />
        <span className="sm:hidden">{t('demo.bannerCompact')}</span>
        <span className="hidden sm:inline">{t('demo.banner')}</span>
      </div>

      <div className="relative mx-auto flex min-h-[calc(100vh-30px)] w-full max-w-md flex-col justify-between overflow-hidden bg-surface shadow-card sm:my-6 sm:min-h-[760px] sm:rounded-3xl sm:border sm:border-line">
        {/* Top Ambient Mandala Glow Halo matching Boards 1, 2, 3 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-saffron-50/75 blur-2xl"
        />

        {/* SCREEN 01: SPLASH LOCKUP */}
        {stage === 'splash' && (
          <div className="relative z-10 flex flex-1 flex-col justify-between pt-6">
            <div className="flex items-center justify-between px-5">
              <span className="rounded-full bg-brand-50 px-3 py-1 text-[11px] font-semibold text-brand-700">
                {t('member.portalLabel')}
              </span>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full px-3 text-[13px] font-bold text-brand-700 hover:bg-brand-50"
              >
                {t('common.signIn', 'Sign In')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-col items-center px-6 py-4 text-center">
              <SakhiWordmark
                size="lg"
                lang={lang}
                subtitle={t('app.subtitle')}
              />
              <Button
                type="button"
                size="lg"
                onClick={() => setStage('welcome')}
                className="mt-7 min-h-[50px] w-full max-w-[260px] rounded-full bg-brand-700 text-[15px] font-bold shadow-elevated hover:bg-brand-600"
              >
                {lang === 'te' ? 'ప్రారంభించండి' : 'Continue'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="pt-2">
              <WelcomeCommunityIllustration className="h-[235px] max-w-none" />
            </div>
          </div>
        )}

        {/* SCREEN 02: WELCOME (BOARD 3 SCREEN 1 DESIGN REFERENCE) */}
        {stage === 'welcome' && (
          <div className="relative z-10 flex flex-1 flex-col justify-between px-5 pb-6 pt-4">
            {/* Compact Top Action Bar */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setLang(lang === 'en' ? 'te' : 'en')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-surface-subtle px-3 text-[12.5px] font-bold text-ink-primary transition-colors hover:bg-brand-50"
              >
                <Globe className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
                <span>{lang === 'en' ? 'తెలుగు' : 'EN'}</span>
              </button>

              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-4 text-[13px] font-bold text-brand-700 transition-colors hover:bg-brand-100"
              >
                <span>{t('common.signIn', 'Sign In')}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {/* Centered SakhiSetu Lockup + SHG Women Under Tree Scene */}
            <div className="my-auto flex flex-col items-center py-3 text-center">
              <SakhiWordmark
                size="lg"
                lang={lang}
                subtitle={t('app.subtitle')}
              />

              <WelcomeCommunityIllustration className="mt-4 h-[206px]" />

              <h1 className="mt-3 max-w-[290px] font-display text-[20px] font-extrabold leading-snug tracking-tight text-ink-primary">
                {lang === 'te'
                  ? 'మహిళా సాధికారత • సమగ్ర సంఘ అభివృద్ధి'
                  : 'Empowering Women, Strengthening Communities'}
              </h1>

              {/* 3 Indicator Dots */}
              <div className="mt-3.5 flex items-center justify-center gap-1.5" aria-hidden="true">
                <span className="h-2 w-5 rounded-full bg-brand-700" />
                <span className="h-2 w-2 rounded-full bg-brand-200" />
                <span className="h-2 w-2 rounded-full bg-brand-200" />
              </div>
            </div>

            {/* Primary Get Started + Language Secondary Pill matching 02-welcome.png */}
            <div className="space-y-2.5 pt-1">
              <Button
                type="button"
                size="lg"
                onClick={() => {
                  setSlideIndex(0);
                  setStage('onboarding');
                }}
                className="min-h-[52px] w-full rounded-full bg-brand-700 text-[15px] font-bold shadow-card hover:bg-brand-600"
              >
                <span>{lang === 'te' ? 'ప్రారంభించండి' : 'Get Started'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>

              <button
                type="button"
                onClick={() => {
                  setLang(lang === 'en' ? 'te' : 'en');
                  setSlideIndex(0);
                  setStage('onboarding');
                }}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-line bg-surface-subtle px-4 text-[13.5px] font-bold text-ink-primary transition-colors hover:border-brand-300 hover:bg-brand-50"
              >
                <Languages className="h-4 w-4 text-brand-700" aria-hidden="true" />
                <span>{lang === 'en' ? 'తెలుగులో కొనసాగండి' : 'Continue in English'}</span>
              </button>

              {canInstall && (
                <button
                  type="button"
                  onClick={() => void promptInstall()}
                  className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold text-brand-700 hover:underline"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('member.installApp')}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* SCREEN 03: INTERACTIVE ONBOARDING SLIDES (BOARD 1 & BOARD 2 REFERENCE) */}
        {stage === 'onboarding' && (
          <div className="relative z-10 flex flex-1 flex-col justify-between px-5 pb-6 pt-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  slideIndex > 0 ? setSlideIndex((i) => i - 1) : setStage('welcome')
                }
                aria-label={t('common.back', 'Back')}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface-subtle text-ink-primary transition-colors hover:bg-brand-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center rounded-full px-3 text-[13px] font-bold text-ink-secondary hover:bg-brand-50 hover:text-brand-700"
                >
                  {lang === 'te' ? 'దాటవేయి • సైన్ ఇన్' : 'Skip • Sign In'}
                </Link>
              </div>
            </div>

            <div className="my-auto flex flex-col items-center py-2 text-center">
              {activeSlide.illustration}

              <h1 className="mt-4 max-w-[300px] font-display text-[22px] font-extrabold leading-tight tracking-tight text-ink-primary">
                {activeSlide.title}
              </h1>
              <p className="mt-2 max-w-[310px] text-[13.5px] leading-relaxed text-ink-secondary">
                {activeSlide.desc}
              </p>

              {activeSlide.showPermissions && (
                <div className="mt-4 w-full space-y-2 text-left">
                  <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface-subtle px-3.5 py-2.5 text-[12px]">
                    <WifiOff className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                    <span className="text-ink-secondary">
                      {lang === 'te'
                        ? 'ఆఫ్‌లైన్ క్యాష్: నెట్‌వర్క్ లేనప్పుడు చివరి పాస్‌బుక్ చూపుతుంది.'
                        : 'Offline Read Cache: Safely view saved passbook snapshots offline.'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface-subtle px-3.5 py-2.5 text-[12px]">
                    <BellRing className="h-4 w-4 shrink-0 text-saffron-600" aria-hidden="true" />
                    <span className="text-ink-secondary">
                      {lang === 'te'
                        ? 'అలర్ట్‌లు: ఈఎంఐ తేదీలు మరియు సమావేశ ప్రకటనలు.'
                        : 'Reminders: Timely updates for EMIs and SHG meetings.'}
                    </span>
                  </div>
                </div>
              )}

              {/* Dots */}
              <div className="mt-5 flex items-center justify-center gap-1.5" aria-hidden="true">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setSlideIndex(idx)}
                    className={cn(
                      'h-2 rounded-full transition-all',
                      idx === slideIndex ? 'w-6 bg-brand-700' : 'w-2 bg-brand-200',
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <Button
                type="button"
                size="lg"
                onClick={() => {
                  if (slideIndex < slides.length - 1) {
                    setSlideIndex((i) => i + 1);
                  } else {
                    setStage('language');
                  }
                }}
                className="min-h-[52px] w-full rounded-full bg-brand-700 text-[15px] font-bold shadow-card hover:bg-brand-600"
              >
                <span>
                  {slideIndex < slides.length - 1
                    ? lang === 'te'
                      ? 'తదుపరి'
                      : 'Next'
                    : lang === 'te'
                      ? 'భాషను ఎంచుకోండి'
                      : 'Choose Language'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}

        {/* SCREEN 04: CHOOSE YOUR LANGUAGE (BOARD 3 SCREEN 3 REFERENCE) */}
        {stage === 'language' && (
          <div className="relative z-10 flex flex-1 flex-col justify-between px-5 pb-6 pt-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStage('onboarding')}
                aria-label={t('common.back', 'Back')}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface-subtle text-ink-primary transition-colors hover:bg-brand-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full px-3 text-[13px] font-bold text-brand-700 hover:bg-brand-50"
              >
                {t('common.signIn', 'Sign In')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="my-auto space-y-5 py-4">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-100 bg-brand-50 shadow-2xs">
                  <SakhiLogoMark className="h-10 w-10" variant="light" />
                </div>
                <h1 className="mt-4 font-display text-[22px] font-extrabold tracking-tight text-ink-primary">
                  {lang === 'te' ? 'మీ భాషను ఎంచుకోండి' : 'Choose Your Language'}
                </h1>
                <p className="mt-1 text-[13px] text-ink-muted">
                  {lang === 'te'
                    ? 'మీరు ఎంచుకున్న భాషలో మాత్రమే యాప్ చూపబడుతుంది.'
                    : 'IndiraMitra displays the entire app in one active language at a time.'}
                </p>
              </div>

              <div className="space-y-3" role="radiogroup" aria-label={t('member.languagePref')}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={lang === 'en'}
                  onClick={() => setLang('en')}
                  className={cn(
                    'flex min-h-[72px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all',
                    lang === 'en'
                      ? 'border-brand-700 bg-brand-50/70 shadow-xs ring-1 ring-brand-700/20'
                      : 'border-line bg-surface hover:border-brand-200',
                  )}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 font-display text-[14px] font-extrabold text-brand-800">
                      EN
                    </div>
                    <div>
                      <p className="font-display text-[15px] font-bold text-ink-primary">English</p>
                      <p className="text-[12px] text-ink-muted">Use the app in English</p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2',
                      lang === 'en'
                        ? 'border-brand-700 bg-brand-700 text-white'
                        : 'border-line-strong bg-surface',
                    )}
                  >
                    {lang === 'en' && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={lang === 'te'}
                  onClick={() => setLang('te')}
                  className={cn(
                    'flex min-h-[72px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all',
                    lang === 'te'
                      ? 'border-brand-700 bg-brand-50/70 shadow-xs ring-1 ring-brand-700/20'
                      : 'border-line bg-surface hover:border-brand-200',
                  )}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-saffron-50 font-sans text-[16px] font-bold text-saffron-700">
                      అ
                    </div>
                    <div>
                      <p className="font-display text-[15px] font-bold text-ink-primary">తెలుగు</p>
                      <p className="text-[12px] text-ink-muted">యాప్‌ను తెలుగులో ఉపయోగించండి</p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2',
                      lang === 'te'
                        ? 'border-brand-700 bg-brand-700 text-white'
                        : 'border-line-strong bg-surface',
                    )}
                  >
                    {lang === 'te' && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  </span>
                </button>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <Button
                type="button"
                size="lg"
                onClick={handleContinueFromLanguage}
                className="min-h-[52px] w-full rounded-full bg-brand-700 text-[15px] font-bold shadow-card hover:bg-brand-600"
              >
                <span>{lang === 'te' ? 'లాగిన్‌కు కొనసాగండి' : 'Continue'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-[11.5px] text-ink-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
                <span>
                  {lang === 'te'
                    ? 'గోప్యత రక్షిత డిజిటల్ పాస్‌బుక్'
                    : 'DPDP privacy-protected member ledger'}
                </span>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
