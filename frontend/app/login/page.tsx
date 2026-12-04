'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Globe, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { loginSchema } from '@contracts/validation';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox, FieldError, Input, Label, PasswordInput } from '@/components/ui/form-controls';
import { Alert } from '@/components/ui/alert';

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { login, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const [serverError, setServerError] = useState<string | null>(null);
  const [rememberUsername, setRememberUsername] = useState(false);
  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';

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
          `Administrator accounts sign in on the dedicated Admin Command Centre (${adminUrl}/login).`,
        );
      }
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Authentication failed');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <div className="border-b border-amber-200/80 bg-amber-50/75 px-4 py-1.5 text-center text-[11px] font-medium text-amber-900">
        <ShieldAlert className="mr-1.5 inline h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
        {t('demo.banner')}
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-xl border border-line bg-surface shadow-elevated lg:grid-cols-12">
          {/* Brand Context Column */}
          <div className="flex flex-col justify-between bg-brand-800 p-8 text-white lg:col-span-5">
            <div>
              <Link href="/" className="inline-flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 text-[13px] font-bold text-white ring-1 ring-white/25">
                  SS
                </div>
                <span className="text-[18px] font-semibold tracking-tight">{t('app.name')}</span>
              </Link>
              <h1 className="mt-8 text-[24px] font-semibold leading-snug tracking-tight">
                SHG Digital Governance &amp; Financial Ledger
              </h1>
              <p className="mt-3 text-[13px] leading-relaxed text-emerald-100/85">
                Unified access for state &amp; district administrators, field officers, and SHG
                office bearers with geographic scope isolation and verifiable accounting.
              </p>
            </div>

            <div className="mt-10 space-y-2.5 border-t border-white/15 pt-5 text-[12px] text-emerald-100/80">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>Protected by Argon2id hashing and rotated refresh session tokens.</span>
              </div>
              <p className="text-[11px] text-emerald-100/70">
                Authorized independent prototype environment. Please contact your system
                administrator for assigned credentials.
              </p>
            </div>
          </div>

          {/* Login Form Column */}
          <div className="p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium uppercase tracking-wider text-ink-muted">
                Secure Sign In
              </span>
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => setLang(lang === 'en' ? 'te' : 'en')}
              >
                <Globe className="h-3.5 w-3.5 text-ink-muted" />
                {lang === 'en' ? 'తెలుగు' : 'English'}
              </Button>
            </div>

            <Card className="mt-4 border-0 shadow-none">
              <CardHeader className="px-0 pt-2">
                <CardTitle className="text-[22px] font-semibold">
                  {lang === 'te' ? 'సఖిసేతు పోర్టల్‌లో సైన్ ఇన్ చేయండి' : 'Welcome back'}
                </CardTitle>
                <CardDescription>
                  {lang === 'te'
                    ? 'మీ ఖాతా వివరాలతో లాగిన్ అవ్వండి.'
                    : 'Enter your assigned username and password to continue to your workspace.'}
                </CardDescription>
              </CardHeader>

              <CardContent className="px-0 pt-2">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  {serverError && (
                    <Alert variant="error" title="Sign in unsuccessful">
                      {serverError}
                    </Alert>
                  )}

                  <div>
                    <Label htmlFor="username" required>
                      {lang === 'te' ? 'వినియోగదారు పేరు' : 'Username'}
                    </Label>
                    <Input
                      id="username"
                      autoComplete="username"
                      placeholder="Enter your username"
                      error={Boolean(errors.username)}
                      {...register('username')}
                    />
                    <FieldError message={errors.username?.message} />
                  </div>

                  <div>
                    <Label htmlFor="password" required>
                      {lang === 'te' ? 'పాస్‌వర్డ్' : 'Password'}
                    </Label>
                    <PasswordInput
                      id="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      error={Boolean(errors.password)}
                      {...register('password')}
                    />
                    <FieldError message={errors.password?.message} />
                  </div>

                  <div className="flex items-center justify-between pt-0.5">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-ink-secondary">
                      <Checkbox
                        checked={rememberUsername}
                        onChange={(e) => setRememberUsername(e.target.checked)}
                      />
                      <span>Remember username on this device</span>
                    </label>
                  </div>

                  <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    {isSubmitting ? 'Signing in...' : 'Sign In'}
                  </Button>
                </form>

                <div className="mt-6 rounded-lg border border-line bg-surface-subtle p-3.5 text-[12px] leading-relaxed text-ink-secondary">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                    <span>
                      <strong>DPDP Privacy Notice:</strong> Only authorized operational data is
                      processed. Real Aadhaar credentials and live banking authorizations are not
                      active in this prototype.
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <footer className="border-t border-line bg-surface px-4 py-3 text-center text-[12px] text-ink-muted">
        SakhiSetu Platform Prototype • Independent SHG Digital Governance Suite •{' '}
        <Link href="/" className="font-medium text-brand-700 hover:underline">
          Platform Overview
        </Link>{' '}
        •{' '}
        <a href={`${adminUrl}/login`} className="font-medium text-brand-700 hover:underline">
          Admin Command Centre
        </a>
      </footer>
    </div>
  );
}
