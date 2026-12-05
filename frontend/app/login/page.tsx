'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  HelpCircle,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
  WifiOff,
} from 'lucide-react';
import { loginSchema } from '@contracts/validation';
import { ApiError, getApiBaseUrl, type ApiErrorCode } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox, FieldError, Input, Label, PasswordInput } from '@/components/ui/form-controls';
import {
  RuralSunriseIllustration,
  SakhiWordmark,
} from '@/features/member/components/SakhiIllustrations';

type LoginFormValues = z.infer<typeof loginSchema>;

function formatLoginErrorMessage(err: unknown, lang: 'en' | 'te'): { message: string; code?: ApiErrorCode } {
  if (err instanceof ApiError) {
    if (err.code === 'OFFLINE') {
      return {
        code: 'OFFLINE',
        message:
          lang === 'te'
            ? 'మీ ఫోన్ ఆఫ్‌లైన్‌లో ఉంది. దయచేసి ఇంటర్నెట్ ఆన్ చేసి మళ్లీ ప్రయత్నించండి.'
            : 'You appear to be offline. Connect to mobile data or Wi-Fi and try again.',
      };
    }
    if (err.code === 'TIMEOUT') {
      return {
        code: 'TIMEOUT',
        message:
          lang === 'te'
            ? 'సర్వర్ స్పందించడానికి ఎక్కువ సమయం పడుతోంది. కొద్ది క్షణాల్లో మళ్లీ ప్రయత్నించండి.'
            : 'Server request timed out. The API may still be starting up—please retry shortly.',
      };
    }
    if (err.code === 'SERVER_UNREACHABLE') {
      const apiBase = getApiBaseUrl();
      return {
        code: 'SERVER_UNREACHABLE',
        message:
          lang === 'te'
            ? `IndiraMitra సర్వర్ (${apiBase}) అందుబాటులో లేదు. బ్యాకెండ్ API నడుస్తోందో లేదో తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.`
            : `Cannot connect to IndiraMitra API (${apiBase}). Ensure the backend server is running and tap Retry.`,
      };
    }
    return { code: err.code, message: err.message };
  }
  return { message: err instanceof Error ? err.message : 'Authentication failed' };
}

export default function LoginPage() {
  const router = useRouter();
  const { login, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const online = useOnlineStatus();
  const [serverError, setServerError] = useState<{ message: string; code?: ApiErrorCode } | null>(null);
  const [rememberUsername, setRememberUsername] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('sakhisetu_remembered_user');
      if (saved) {
        setValue('username', saved);
        setRememberUsername(true);
      }
    }
  }, [setValue]);

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    if (!online) {
      setServerError({
        code: 'OFFLINE',
        message:
          lang === 'te'
            ? 'మీరు ఆఫ్‌లైన్‌లో ఉన్నారు. సైన్ ఇన్ చేయడానికి ఇంటర్నెట్ కనెక్షన్ అవసరం.'
            : 'You are currently offline. Internet connectivity is required to sign in.',
      });
      return;
    }

    try {
      if (typeof window !== 'undefined') {
        if (rememberUsername) {
          window.localStorage.setItem('sakhisetu_remembered_user', values.username);
        } else {
          window.localStorage.removeItem('sakhisetu_remembered_user');
        }
      }

      const profile = await login(values.username, values.password);
      if (profile.roles.includes('FIELD_OFFICER') || profile.roles.includes('CRP')) {
        router.push('/field');
      } else if (
        profile.roles.some((r) =>
          ['SHG_MEMBER', 'SHG_PRESIDENT', 'SHG_SECRETARY', 'SHG_TREASURER'].includes(r),
        )
      ) {
        router.push('/member');
      } else {
        await logout();
        setServerError({
          message:
            lang === 'te'
              ? 'ఈ మొబైల్ యాప్ కేవలం SHG సభ్యులు మరియు ఫీల్డ్ ఆఫీసర్లకు మాత్రమే.'
              : 'This mobile app is for SHG Members and Field Officers only.',
        });
      }
    } catch (err: unknown) {
      setServerError(formatLoginErrorMessage(err, lang));
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      {/* Compact Prototype Banner */}
      <div className="border-b border-saffron-200 bg-saffron-50 px-3 py-1.5 text-center text-[10.5px] font-semibold text-saffron-700 sm:text-[11px]">
        <ShieldAlert className="mr-1 inline h-3 w-3 shrink-0 text-saffron-600" aria-hidden="true" />
        <span className="sm:hidden">{t('demo.bannerCompact')}</span>
        <span className="hidden sm:inline">{t('demo.banner')}</span>
      </div>

      <div className="relative mx-auto flex min-h-[calc(100vh-30px)] w-full max-w-md flex-col justify-between overflow-hidden bg-surface shadow-card sm:my-6 sm:min-h-0 sm:rounded-3xl sm:border sm:border-line">
        {/* Top Ambient Mandala Wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full bg-saffron-50/75 blur-2xl"
        />

        <div className="relative z-10 flex flex-1 flex-col">
          {/* Compact Mobile Navigation Row */}
          <div className="flex items-center justify-between px-4 pb-1 pt-3.5">
            <Link
              href="/"
              aria-label={t('common.back', 'Back')}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface-subtle text-ink-primary transition-colors hover:bg-brand-50 hover:text-brand-700"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>

            <span className="rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-[11px] font-semibold text-brand-700">
              {t('member.portalLabel')}
            </span>
          </div>

          {/* Centered Indira Mitra Brand Lockup & Member Login Heading */}
          <div className="px-5 pt-2 text-center">
            <SakhiWordmark size="md" lang={lang} subtitle={t('app.subtitle')} />

            <h1 className="mt-3.5 font-display text-[22px] font-extrabold leading-tight tracking-tight text-ink-primary">
              {lang === 'te' ? 'సభ్యుల లాగిన్' : 'Member Login'}
            </h1>
            <p className="mt-0.5 text-[12.5px] text-ink-muted">
              {lang === 'te' ? 'మీ సంఘ ఖాతాలో సైన్ ఇన్ చేయండి' : 'Access your SHG member account'}
            </p>
          </div>

          {/* Segmented [English | తెలుగు] Toggle matching Boards 1 & 2 */}
          <div className="px-5 pt-3.5">
            <div
              role="group"
              aria-label={t('member.languagePref')}
              className="mx-auto grid max-w-[260px] grid-cols-2 rounded-full border border-line bg-surface-subtle p-1"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={cn(
                  'min-h-[44px] rounded-full text-[13px] font-bold transition-all',
                  lang === 'en'
                    ? 'bg-brand-700 text-white shadow-xs'
                    : 'text-ink-secondary hover:text-brand-700',
                )}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('te')}
                className={cn(
                  'min-h-[44px] rounded-full text-[13px] font-bold transition-all',
                  lang === 'te'
                    ? 'bg-brand-700 text-white shadow-xs'
                    : 'text-ink-secondary hover:text-brand-700',
                )}
              >
                తెలుగు
              </button>
            </div>
          </div>

          {/* Sign-In Form (explicit POST method prevents pre-hydration credential query leakage) */}
          <div className="flex-1 px-5 pb-4 pt-3.5">
            <form method="post" onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
              {!online && (
                <Alert
                  variant="warning"
                  title={lang === 'te' ? 'ఆఫ్‌లైన్ స్థితి' : 'Offline Mode'}
                >
                  <div className="flex items-start gap-2">
                    <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {lang === 'te'
                        ? 'సైన్ ఇన్ చేయడానికి ఇంటర్నెట్ కనెక్షన్ అవసరం.'
                        : 'Internet connectivity is needed to verify your account.'}
                    </span>
                  </div>
                </Alert>
              )}

              {serverError && (
                <Alert
                  variant="error"
                  title={lang === 'te' ? 'సైన్ ఇన్ విఫలమైంది' : 'Sign in unsuccessful'}
                >
                  <div className="space-y-2.5">
                    <p>{serverError.message}</p>
                    {(serverError.code === 'OFFLINE' ||
                      serverError.code === 'TIMEOUT' ||
                      serverError.code === 'SERVER_UNREACHABLE') && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-[44px] rounded-xl border-rose-300 bg-white px-3.5 text-rose-900 hover:bg-rose-50"
                        onClick={() => void handleSubmit(onSubmit)()}
                        disabled={isSubmitting}
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('common.retry', 'Retry')}
                      </Button>
                    )}
                  </div>
                </Alert>
              )}

              <div>
                <Label htmlFor="username" required>
                  {lang === 'te' ? 'వినియోగదారు పేరు' : 'Username'}
                </Label>
                <div className="relative mt-1">
                  <UserIcon
                    className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="username"
                    autoComplete="username"
                    placeholder={lang === 'te' ? 'మీ వినియోగదారు పేరు' : 'Enter your username'}
                    className="h-12 rounded-xl border-line bg-surface-subtle/40 pl-10 text-[15px] focus:bg-surface"
                    error={Boolean(errors.username)}
                    {...register('username')}
                  />
                </div>
                <FieldError message={errors.username?.message} />
              </div>

              <div>
                <Label htmlFor="password" required>
                  {lang === 'te' ? 'పాస్‌వర్డ్' : 'Password'}
                </Label>
                <div className="relative mt-1">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <PasswordInput
                    id="password"
                    autoComplete="current-password"
                    placeholder={lang === 'te' ? 'మీ పాస్‌వర్డ్' : 'Enter your password'}
                    className="h-12 rounded-xl border-line bg-surface-subtle/40 pl-10 text-[15px] focus:bg-surface"
                    error={Boolean(errors.password)}
                    {...register('password')}
                  />
                </div>
                <FieldError message={errors.password?.message} />
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-[13px] text-ink-secondary">
                  <Checkbox
                    checked={rememberUsername}
                    onChange={(e) => setRememberUsername(e.target.checked)}
                  />
                  <span>{lang === 'te' ? 'గుర్తుంచుకోండి' : 'Remember me'}</span>
                </label>

                <Dialog>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-brand-700 hover:underline"
                    >
                      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('member.forgotPassword')}
                    </button>
                  </DialogTrigger>
                  <DialogContent
                    title={t('member.forgotPassword')}
                    description={
                      lang === 'te'
                        ? 'సంఘ ఖాతా పాస్‌వర్డ్ సహాయం'
                        : 'Member password assistance'
                    }
                    className="max-w-sm"
                  >
                    <div className="space-y-3 text-[13px] leading-relaxed text-ink-secondary">
                      <p>
                        {lang === 'te'
                          ? 'మీరు మీ పాస్‌వర్డ్ మర్చిపోతే, భద్రతా కారణాల దృష్ట్యా దయచేసి మీ SHG అధ్యక్షురాలు, ఫీల్డ్ ఆఫీసర్ లేదా మండల నిర్వాహకుడిని సంప్రదించి పాస్‌వర్డ్ రీసెట్ చేయించుకోండి.'
                          : 'For member account security, self-service SMS resets are disabled in this prototype. Please ask your assigned Field Officer, SHG Secretary, or District Admin to issue a password reset.'}
                      </p>
                      <div className="rounded-xl border border-brand-100 bg-brand-50 p-3 text-[12px] text-brand-800">
                        {lang === 'te'
                          ? 'గమనిక: మీ పాస్‌వర్డ్‌ను ఎవరితోనూ పంచుకోవద్దు.'
                          : 'Security note: Never share your assigned password or verification codes.'}
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              <Button
                type="submit"
                size="lg"
                className="min-h-[52px] w-full rounded-full bg-brand-700 text-[15px] font-bold shadow-card hover:bg-brand-600"
                loading={isSubmitting}
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                {isSubmitting ? t('common.loading') : t('common.signIn', 'Sign In')}
              </Button>
            </form>

            <div className="mt-4 rounded-2xl border border-brand-100 bg-brand-50/70 p-3 text-[11.5px] leading-relaxed text-ink-secondary">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <span>
                  {lang === 'te'
                    ? 'డిపిడిపి భద్రతా నియమాల ప్రకారం అనుమతించబడిన సంఘ సమాచారం మాత్రమే ప్రాసెస్ చేయబడుతుంది.'
                    : 'DPDP privacy protected: Only authorized SHG operational data is processed.'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Rural Village Horizon Wave matching Boards 1, 2, 3 Login Screens */}
        <RuralSunriseIllustration className="h-[74px] sm:h-[82px]" />
      </div>
    </div>
  );
}
