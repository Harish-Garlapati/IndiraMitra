'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Banknote,
  Bell,
  Building2,
  Globe,
  Home,
  LayoutGrid,
  ShieldAlert,
  User,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth, useI18n, useNotifications, useOnlineStatus } from '@/hooks';
import { authService } from '@/services/auth.service';
import { cn } from '@/lib/utils';
import { SakhiLogoMark } from './SakhiIllustrations';

const SERVICE_SUBROUTES = new Set([
  '/member/services',
  '/member/loans',
  '/member/payments',
  '/member/meetings',
  '/member/schemes',
  '/member/business',
  '/member/training',
  '/member/grievances',
  '/member/notifications',
]);

const PROFILE_SUBROUTES = new Set(['/member/privacy', '/member/settings', '/member/help']);

const SECTION_TITLE_KEYS: Record<string, { key: string; fallback: string }> = {
  '/member': { key: 'member.home', fallback: 'Home' },
  '/member/shg': { key: 'member.myShg', fallback: 'My SHG' },
  '/member/savings': { key: 'member.savings', fallback: 'Savings' },
  '/member/services': { key: 'member.services', fallback: 'Services' },
  '/member/loans': { key: 'member.loans', fallback: 'Loans' },
  '/member/payments': { key: 'member.payments', fallback: 'Payments' },
  '/member/meetings': { key: 'member.meetings', fallback: 'Meetings' },
  '/member/schemes': { key: 'member.schemes', fallback: 'Schemes' },
  '/member/business': { key: 'member.business', fallback: 'Business' },
  '/member/training': { key: 'member.training', fallback: 'Training' },
  '/member/grievances': { key: 'member.grievances', fallback: 'Grievances' },
  '/member/notifications': { key: 'member.notifications', fallback: 'Notifications' },
  '/member/profile': { key: 'member.profile', fallback: 'Profile' },
  '/member/privacy': { key: 'member.privacy', fallback: 'Privacy & DPDP' },
  '/member/settings': { key: 'member.settings', fallback: 'App Settings' },
  '/member/help': { key: 'member.help', fallback: 'Help & Support' },
};

const DESKTOP_TABS = [
  { href: '/member', labelKey: 'member.home', fallback: 'Home', icon: Home },
  { href: '/member/shg', labelKey: 'member.myShg', fallback: 'My SHG', icon: Building2 },
  { href: '/member/savings', labelKey: 'member.savings', fallback: 'Savings', icon: Banknote },
  { href: '/member/services', labelKey: 'member.services', fallback: 'Services', icon: LayoutGrid },
  { href: '/member/profile', labelKey: 'member.profile', fallback: 'Profile', icon: User },
];

export function MemberAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();
  const { lang, setLang, t } = useI18n();
  const online = useOnlineStatus();
  const notifQuery = useNotifications(Boolean(user));

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface p-2 shadow-card">
            <SakhiLogoMark className="h-10 w-10 animate-pulse" variant="light" />
          </div>
          <p className="mt-3 text-[13px] font-medium text-ink-secondary">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const isHome = pathname === '/member';
  const isServiceDetail = SERVICE_SUBROUTES.has(pathname) && pathname !== '/member/services';
  const isProfileDetail = PROFILE_SUBROUTES.has(pathname);
  const backHref = isServiceDetail
    ? '/member/services'
    : isProfileDetail
      ? '/member/profile'
      : '/member';

  const titleMeta = SECTION_TITLE_KEYS[pathname] || SECTION_TITLE_KEYS['/member'];
  const pageTitle = t(titleMeta.key, titleMeta.fallback);
  const unreadCount = notifQuery.data?.unreadCount || 0;
  const displayName = lang === 'te' && user.fullNameTe ? user.fullNameTe : user.fullName;
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  const handleToggleLanguage = () => {
    const next = lang === 'en' ? 'te' : 'en';
    setLang(next);
    if (online) {
      authService.updateLanguage(next).catch(() => undefined);
    }
  };

  const bottomTabs = [
    { href: '/member', label: t('member.home', 'Home'), icon: Home, matchExact: true },
    { href: '/member/shg', label: t('member.myShg', 'My SHG'), icon: Building2, matchExact: false },
    {
      href: '/member/savings',
      label: t('member.savings', 'Savings'),
      icon: Banknote,
      matchExact: false,
    },
    {
      href: '/member/services',
      label: t('member.services', 'Services'),
      icon: LayoutGrid,
      matchServices: true,
    },
    {
      href: '/member/profile',
      label: t('member.profile', 'Profile'),
      icon: User,
      matchProfile: true,
    },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-canvas text-ink-primary">
      {/* Compact Prototype Disclosure */}
      <div className="border-b border-saffron-200 bg-saffron-50 px-3 py-1 text-center text-[10.5px] font-semibold text-saffron-700 sm:text-[11px]">
        <ShieldAlert className="mr-1 inline h-3 w-3 shrink-0 text-saffron-600" aria-hidden="true" />
        <span className="sm:hidden">{t('demo.bannerCompact')}</span>
        <span className="hidden sm:inline">{t('demo.banner')}</span>
      </div>

      {/* Warm Ivory Frosted App Header matching Approved Design Direction A + C */}
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {!isHome ? (
              <Link
                href={backHref}
                aria-label={t('common.back', 'Back')}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink-primary shadow-2xs transition-colors hover:bg-brand-50 active:scale-95"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href="/member"
                className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl pr-1"
              >
                <SakhiLogoMark className="h-8 w-8" variant="light" />
                <span className="font-display text-[17px] font-extrabold tracking-tight text-brand-700">
                  {t('app.name', 'SakhiSetu')}
                </span>
              </Link>
            )}

            {!isHome && (
              <div className="min-w-0">
                <p className="truncate font-display text-[17px] font-bold leading-tight tracking-tight text-ink-primary">
                  {pageTitle}
                </p>
                <p className="truncate text-[11px] font-medium text-ink-muted">
                  {isServiceDetail
                    ? t('member.services', 'Services')
                    : isProfileDetail
                      ? t('member.profile', 'Profile')
                      : t('app.name', 'SakhiSetu')}
                </p>
              </div>
            )}
          </div>

          {/* Desktop Inline Top Navigation (>= lg) */}
          <nav aria-label="Member desktop navigation" className="hidden items-center gap-1 lg:flex">
            {DESKTOP_TABS.map((tab) => {
              const Icon = tab.icon;
              const active =
                tab.href === '/member/services'
                  ? SERVICE_SUBROUTES.has(pathname)
                  : tab.href === '/member/profile'
                    ? pathname === '/member/profile' || PROFILE_SUBROUTES.has(pathname)
                    : pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    'flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-[13px] font-semibold transition-colors',
                    active
                      ? 'bg-brand-700 text-white shadow-xs'
                      : 'text-ink-secondary hover:bg-brand-50 hover:text-brand-700',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t(tab.labelKey, tab.fallback)}</span>
                </Link>
              );
            })}
          </nav>

          {/* Accessible 44px+ Utility Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span
              role="status"
              aria-label={online ? t('common.online') : t('common.offline')}
              className={cn(
                'inline-flex h-8 items-center gap-1 rounded-full border px-2 text-[11px] font-semibold',
                online
                  ? 'border-brand-200 bg-brand-50 text-brand-700'
                  : 'border-saffron-200 bg-saffron-50 text-saffron-700',
              )}
            >
              {online ? (
                <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className={cn(!online ? 'inline' : 'hidden sm:inline')}>
                {online ? t('common.online') : t('common.offline')}
              </span>
            </span>

            <button
              type="button"
              onClick={handleToggleLanguage}
              aria-label="Switch Language"
              title="Switch Language"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[12.5px] font-semibold text-ink-primary shadow-2xs transition-colors hover:bg-brand-50 active:scale-95"
            >
              <Globe className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
              <span>{lang === 'en' ? 'తెలుగు' : 'EN'}</span>
            </button>

            <Link
              href="/member/notifications"
              aria-label={t('member.notifications', 'Notifications')}
              className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink-primary shadow-2xs transition-colors hover:bg-brand-50 active:scale-95"
            >
              <Bell className="h-4.5 w-4.5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-white bg-saffron-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <Link
              href="/member/profile"
              aria-label={t('member.profile', 'Profile')}
              className="hidden h-11 w-11 items-center justify-center rounded-full bg-brand-700 font-display text-[13px] font-extrabold text-white shadow-xs transition-transform hover:scale-105 sm:flex"
            >
              {initials || 'M'}
            </Link>
          </div>
        </div>
      </header>

      {/* Network Offline Banner */}
      {!online && (
        <div
          role="status"
          className="border-b border-saffron-200 bg-saffron-50 px-4 py-2 text-center text-[12px] font-semibold text-saffron-700"
        >
          {t('common.offlineNotice')}
        </div>
      )}

      {/* Scrollable Main Content Container */}
      <main className="animate-fade-slide mx-auto w-full max-w-5xl px-3.5 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-3.5 sm:px-6 sm:pt-5 lg:pb-10">
        {children}
      </main>

      {/* Approved 5-Item Mobile Bottom Navigation (< lg) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-2 pb-[calc(0.4rem+env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-6px_24px_rgba(38,59,51,0.06)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-xl grid-cols-5 gap-1">
          {bottomTabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.matchServices
              ? SERVICE_SUBROUTES.has(pathname)
              : tab.matchProfile
                ? pathname === '/member/profile' || PROFILE_SUBROUTES.has(pathname)
                : tab.matchExact
                  ? pathname === tab.href
                  : pathname.startsWith(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-center transition-all active:scale-95',
                  active
                    ? 'bg-brand-700 text-white shadow-xs'
                    : 'text-ink-secondary hover:bg-brand-50 hover:text-brand-700',
                )}
              >
                <Icon className="h-[19px] w-[19px] shrink-0" aria-hidden="true" />
                <span
                  className={cn(
                    'max-w-full truncate text-[10.5px] leading-tight',
                    active ? 'font-bold text-white' : 'font-semibold text-ink-secondary',
                  )}
                >
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
