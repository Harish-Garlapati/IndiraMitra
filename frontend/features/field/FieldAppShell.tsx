'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ClipboardCheck,
  Globe,
  Home,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth, useI18n, useOnlineStatus } from '@/hooks';
import { cn } from '@/lib/utils';
import { IndiraMitraLogoMark } from '@/features/member/components/SakhiIllustrations';

const FIELD_TABS = [
  { href: '#overview', labelEn: 'Overview', labelTe: 'సమీక్ష', icon: Home },
  { href: '#sync', labelEn: 'Collect & Sync', labelTe: 'కలెక్షన్', icon: RefreshCw },
  { href: '#visits', labelEn: 'Visits', labelTe: 'సందర్శనలు', icon: ClipboardCheck },
  { href: '#conflicts', labelEn: 'Conflicts', labelTe: 'సమస్యలు', icon: AlertTriangle },
];

export function FieldAppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const online = useOnlineStatus();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-brand-700 border-t-transparent" />
          <p className="mt-3 text-[13px] font-medium text-ink-secondary">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-canvas text-ink-primary">
      <div className="border-b border-amber-200/80 bg-amber-50/90 px-3 py-1 text-center text-[10.5px] font-medium text-amber-900 sm:text-[11px]">
        <ShieldAlert className="mr-1 inline h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
        <span className="sm:hidden">{t('demo.bannerCompact')}</span>
        <span className="hidden sm:inline">{t('demo.banner')}</span>
      </div>

      {/* Mobile-First Sticky App Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
          <Link href="/field" className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-800 to-brand-600 p-1.5 shadow-xs">
              <IndiraMitraLogoMark className="h-7 w-7" variant="dark" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold leading-tight text-ink-primary">
                {t('app.name', 'IndiraMitra')}
              </p>
              <p className="truncate text-[11px] font-medium text-ink-muted">
                {t('field.portalLabel', 'Field Officer App')}
              </p>
            </div>
          </Link>

          <nav aria-label="Field desktop navigation" className="hidden items-center gap-1 lg:flex">
            {FIELD_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <a
                  key={tab.href}
                  href={tab.href}
                  className="flex h-10 items-center gap-2 rounded-lg px-3.5 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary"
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{lang === 'te' ? tab.labelTe : tab.labelEn}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <span
              role="status"
              aria-label={online ? t('common.online') : t('common.offline')}
              className={cn(
                'inline-flex h-8 items-center gap-1 rounded-full border px-2 text-[11px] font-medium',
                online
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-300 bg-amber-50 text-amber-900',
              )}
            >
              {online ? (
                <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {online ? t('common.online') : t('common.offline')}
              </span>
            </span>

            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'te' : 'en')}
              aria-label="Switch Language"
              className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-[12px] font-semibold text-ink-primary transition-colors hover:bg-surface-subtle active:scale-95"
            >
              <Globe className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
              <span>{lang === 'en' ? 'తె' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push('/login');
              }}
              aria-label={t('common.logout', 'Sign out')}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-rose-700 transition-colors hover:bg-rose-50 active:scale-95"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-3.5 pb-[calc(5.75rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6 lg:pb-10">
        {children}
      </main>

      {/* Fixed Android-Style Bottom Navigation for Field Officers (< lg) */}
      <nav
        aria-label="Field mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-1.5 pb-[calc(0.35rem+env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-4px_20px_rgba(16,24,40,0.06)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-xl grid-cols-4 gap-1">
          {FIELD_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <a
                key={tab.href}
                href={tab.href}
                className="flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-center text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary active:scale-95"
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="max-w-full truncate text-[10.5px] font-medium leading-tight">
                  {lang === 'te' ? tab.labelTe : tab.labelEn}
                </span>
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
