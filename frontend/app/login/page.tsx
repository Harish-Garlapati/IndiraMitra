'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Globe, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { loginSchema } from '@contracts/validation';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Checkbox, FieldError, Input, Label, PasswordInput } from '@/components/ui/form-controls';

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
      <div className="border-b border-amber-200/80 bg-amber-50/90 px-3 py-1.5 text-center text-[10.5px] font-medium text-amber-900 sm:text-[11px]">
        <ShieldAlert className="mr-1 inline h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
        <span className="sm:hidden">{t('demo.bannerCompact')}</span>
        <span className="hidden sm:inline">{t('demo.banner')}</span>
      </div>

      <div className="mx-auto flex min-h-[calc(100vh-29px)] w-full max-w-md flex-col bg-surface shadow-card sm:my-6 sm:min-h-0 sm:overflow-hidden sm:rounded-3xl sm:border sm:border-line">
        {/* Top Mobile App Header */}
        <div className="bg-gradient-to-br from-brand-800 via-brand-700 to-teal-700 px-5 pb-8 pt-4 text-white">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              aria-label={t('common.back', 'Back')}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25 transition-colors hover:bg-white/25"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>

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

          <div className="mt-5 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[14px] font-bold text-white ring-1 ring-white/25">
              SS
            </div>
            <div>
              <h1 className="text-[20px] font-bold leading-tight tracking-tight">
                {lang === 'te' ? 'సఖిసేతు పోర్టల్‌లో సైన్ ఇన్ చేయండి' : 'Welcome to SakhiSetu'}
              </h1>
              <p className="text-[12px] text-emerald-100/90">{t('member.slogan')}</p>
            </div>
          </div>
        </div>

        {/* Rounded Mobile Sign-In Form Sheet */}
        <div className="-mt-4 flex-1 rounded-t-3xl bg-surface px-5 pb-6 pt-6">
          <p className="text-[13px] text-ink-secondary">
            {lang === 'te'
              ? 'మీ సభ్యురాలు లేదా ఫీల్డ్ ఆఫీసర్ ఖాతా వివరాలతో లాగిన్ అవ్వండి.'
              : 'Enter your assigned member or field officer username and password to continue.'}
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            {serverError && (
              <Alert variant="error" title="Sign in unsuccessful">
                {serverError}
              </Alert>
            )}

            <div>
              <Label htmlFor="username" required>
                {lang === 'te' ? 'వినియోగదారు పేరు (Username)' : 'Username'}
              </Label>
              <Input
                id="username"
                autoComplete="username"
                placeholder={lang === 'te' ? 'మీ వినియోగదారు పేరు' : 'Enter your username'}
                className="h-12 rounded-xl text-[15px]"
                error={Boolean(errors.username)}
                {...register('username')}
              />
              <FieldError message={errors.username?.message} />
            </div>

            <div>
              <Label htmlFor="password" required>
                {lang === 'te' ? 'పాస్‌వర్డ్ (Password)' : 'Password'}
              </Label>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                placeholder={lang === 'te' ? 'మీ పాస్‌వర్డ్' : 'Enter your password'}
                className="h-12 rounded-xl text-[15px]"
                error={Boolean(errors.password)}
                {...register('password')}
              />
              <FieldError message={errors.password?.message} />
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[13px] text-ink-secondary">
                <Checkbox
                  checked={rememberUsername}
                  onChange={(e) => setRememberUsername(e.target.checked)}
                />
                <span>
                  {lang === 'te' ? 'ఈ ఫోన్‌లో పేరు గుర్తుంచుకోండి' : 'Remember username on this device'}
                </span>
              </label>
            </div>

            <Button
              type="submit"
              size="lg"
              className="min-h-[48px] w-full rounded-2xl text-[15px] font-semibold"
              loading={isSubmitting}
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 rounded-2xl border border-line bg-surface-subtle p-3.5 text-[12px] leading-relaxed text-ink-secondary">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
              <span>
                <strong>{lang === 'te' ? 'గోప్యత సూచన:' : 'DPDP Privacy Notice:'}</strong>{' '}
                {lang === 'te'
                  ? 'ఆధార్ బయోమెట్రిక్ లేదా లైవ్ బ్యాంక్ లావాదేవీలు ఈ నమూనా యాప్‌లో నిల్వ చేయబడవు. ఖాతా వివరాలకు మీ సంఘం నిర్వాహకుడిని సంప్రదించండి.'
                  : 'Only authorized SHG records are processed. Real Aadhaar biometrics and live banking authorizations are inactive in this prototype.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
