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
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { loginSchema } from '@contracts/validation';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox, FieldError, Input, Label, PasswordInput } from '@/components/ui/form-controls';
import {
  RuralSunriseIllustration,
  SakhiLogoMark,
} from '@/features/member/components/SakhiIllustrations';

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { login, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const [serverError, setServerError] = useState<string | null>(null);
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
        setServerError(
          lang === 'te'
            ? 'ఈ మొబైల్ యాప్ కేవలం SHG సభ్యులు మరియు ఫీల్డ్ ఆఫీసర్లకు మాత్రమే.'
            : 'This mobile app is for SHG Members and Field Officers only.',
        );
      }
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Authentication failed');
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      {/* Compact Prototype Banner */}
      <div className="border-b border-amber-200/80 bg-amber-50/90 px-3 py-1.5 text-center text-[10.5px] font-medium text-amber-900 sm:text-[11px]">
        <ShieldAlert className="mr-1 inline h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
        <span className="sm:hidden">{t('demo.bannerCompact')}</span>
        <span className="hidden sm:inline">{t('demo.banner')}</span>
      </div>

      <div className="mx-auto flex min-h-[calc(100vh-29px)] w-full max-w-md flex-col bg-surface shadow-card sm:my-6 sm:min-h-0 sm:overflow-hidden sm:rounded-3xl sm:border sm:border-line">
        {/* Top Mobile Bar */}
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <Link
            href="/"
            aria-label={t('common.back', 'Back')}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface-subtle text-ink-primary transition-colors hover:bg-brand-50 hover:text-brand-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>

          <span className="rounded-full bg-brand-50 px-3 py-1 text-[11px] font-semibold text-brand-800">
            {t('member.portalLabel')}
          </span>
        </div>

        {/* Centered Brand Emblem & Warm Rural Sunrise Header */}
        <div className="px-5 pt-1 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 p-2 ring-1 ring-brand-200/70">
            <SakhiLogoMark className="h-10 w-10" />
          </div>
          <p className="mt-2 text-[12px] font-semibold uppercase tracking-wider text-brand-700">
            {lang === 'te' ? 'సఖిసేతుకు స్వాగతం' : 'Welcome to'}
          </p>
          <h1 className="text-[24px] font-bold leading-tight tracking-tight text-ink-primary">
            SakhiSetu <span className="text-brand-700">{lang === 'te' ? '• సఖిసేతు' : ''}</span>
          </h1>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">{t('member.slogan')}</p>

          <RuralSunriseIllustration className="mt-3 h-[92px] rounded-2xl border border-brand-100" />
        </div>

        {/* Segmented Language Pill Toggle */}
        <div className="px-5 pt-4">
          <div
            role="group"
            aria-label={t('member.languagePref')}
            className="grid grid-cols-2 rounded-full border border-brand-200/80 bg-brand-50/70 p-1"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              className={cn(
                'min-h-[40px] rounded-full text-[13px] font-semibold transition-all',
                lang === 'en'
                  ? 'bg-brand-700 text-white shadow-xs'
                  : 'text-ink-secondary hover:text-brand-800',
              )}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang('te')}
              className={cn(
                'min-h-[40px] rounded-full text-[13px] font-semibold transition-all',
                lang === 'te'
                  ? 'bg-brand-700 text-white shadow-xs'
                  : 'text-ink-secondary hover:text-brand-800',
              )}
            >
              తెలుగు
            </button>
          </div>
        </div>

        {/* Sign-In Form */}
        <div className="flex-1 px-5 pb-6 pt-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <Alert variant="error" title="Sign in unsuccessful">
                {serverError}
              </Alert>
            )}

            <div>
              <Label htmlFor="username" required>
                {lang === 'te' ? 'వినియోగదారు పేరు (Username)' : 'Username'}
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
                  className="h-12 rounded-xl pl-10 text-[15px]"
                  error={Boolean(errors.username)}
                  {...register('username')}
                />
              </div>
              <FieldError message={errors.username?.message} />
            </div>

            <div>
              <Label htmlFor="password" required>
                {lang === 'te' ? 'పాస్‌వర్డ్ (Password)' : 'Password'}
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
                  className="h-12 rounded-xl pl-10 text-[15px]"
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
              className="min-h-[50px] w-full rounded-2xl bg-brand-700 text-[15px] font-semibold shadow-card hover:bg-brand-600"
              loading={isSubmitting}
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-5 rounded-2xl border border-brand-100 bg-brand-50/70 p-3.5 text-[12px] leading-relaxed text-ink-secondary">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
              <div>
                <p className="font-semibold text-ink-primary">
                  {lang === 'te' ? 'డిపిడిపి గోప్యతా సూచన' : 'DPDP Privacy Notice'}
                </p>
                <p className="mt-0.5">
                  {lang === 'te'
                    ? 'ఈ వ్యవస్థలో అనుమతించబడిన SHG కార్యాచరణ డేటా మాత్రమే ప్రాసెస్ చేయబడుతుంది.'
                    : 'Only authorized SHG operational data is processed in this system. Aadhaar biometrics and live banking APIs remain inactive.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
