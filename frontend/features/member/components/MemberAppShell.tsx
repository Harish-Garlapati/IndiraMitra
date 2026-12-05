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
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 p-2 shadow-xs">
            <SakhiLogoMark className="h-10 w-10 animate-pulse" />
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
      <div className="border-b border-amber-200/80 bg-amber-50/90 px-3 py-1 text-center text-[10.5px] font-medium text-amber-900 sm:text-[11px]">
        <ShieldAlert className="mr-1 inline h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
        <span className="sm:hidden">{t('demo.bannerCompact')}</span>
        <span className="hidden sm:inline">{t('demo.banner')}</span>
      </div>

      {/* Android-Style Top App Bar: White on Home, Rich Deep Forest Green (#086B50) on inner screens */}
      <header
        className={cn(
          'sticky top-0 z-30 pt-[env(safe-area-inset-top)] transition-colors duration-200',
          isHome
            ? 'border-b border-line bg-surface/95 text-ink-primary backdrop-blur-md'
            : 'border-b border-brand-800/30 bg-brand-700 text-white shadow-card',
        )}
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {!isHome ? (
              <Link
                href={backHref}
                aria-label={t('common.back', 'Back')}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 active:scale-95"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </Link>
            ) : (
              <Link href="/member" className="flex shrink-0 items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 p-1.5 ring-1 ring-brand-200/70">
                  <SakhiLogoMark className="h-7 w-7" />
                </div>
              </Link>
            )}

            <div className="min-w-0">
              <p
                className={cn(
                  'truncate text-[16px] font-bold leading-tight tracking-tight',
                  isHome ? 'text-ink-primary' : 'text-white',
                )}
              >
                {isHome ? t('app.name', 'SakhiSetu') : pageTitle}
              </p>
              <p
                className={cn(
                  'truncate text-[11px] font-medium',
                  isHome ? 'text-brand-700' : 'text-brand-100',
                )}
              >
                {isHome
                  ? t('member.portalLabel')
                  : isServiceDetail
                    ? t('member.services', 'Services')
                    : isProfileDetail
                      ? t('member.profile', 'Profile')
                      : t('app.name', 'SakhiSetu')}
              </p>
            </div>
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
                    'flex h-10 items-center gap-2 rounded-xl px-3.5 text-[13px] font-semibold transition-colors',
                    isHome
                      ? active
                        ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-200/70'
                        : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
                      : active
                        ? 'bg-white text-brand-800 shadow-xs'
                        : 'text-white/85 hover:bg-white/15 hover:text-white',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t(tab.labelKey, tab.fallback)}</span>
                </Link>
              );
            })}
          </nav>

          {/* Compact Utility Controls */}
          <div className="flex shrink-0 items-center gap-1.5">
            <span
              role="status"
              aria-label={online ? t('common.online') : t('common.offline')}
              className={cn(
                'inline-flex h-8 items-center gap-1 rounded-full border px-2 text-[11px] font-semibold',
                online
                  ? isHome
                    ? 'border-brand-200 bg-brand-50 text-brand-800'
                    : 'border-white/25 bg-white/15 text-white'
                  : 'border-amber-300 bg-amber-50 text-amber-900',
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
              title="Switch Language (English / Telugu)"
              className={cn(
                'inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-[12px] font-semibold transition-colors active:scale-95',
                isHome
                  ? 'border-line bg-surface text-ink-primary hover:bg-surface-subtle'
                  : 'border-white/25 bg-white/15 text-white hover:bg-white/25',
              )}
            >
              <Globe
                className={cn('h-3.5 w-3.5', isHome ? 'text-brand-700' : 'text-white')}
                aria-hidden="true"
              />
              <span>{lang === 'en' ? 'తె' : 'EN'}</span>
            </button>

            <Link
              href="/member/notifications"
              aria-label={t('member.notifications', 'Notifications')}
              className={cn(
                'relative flex h-11 w-11 items-center justify-center rounded-xl border transition-colors active:scale-95',
                isHome
                  ? 'border-line bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
                  : 'border-white/25 bg-white/15 text-white hover:bg-white/25',
              )}
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <Link
              href="/member/profile"
              aria-label={t('member.profile', 'Profile')}
              className={cn(
                'hidden h-10 w-10 items-center justify-center rounded-full text-[12px] font-bold shadow-xs transition-transform hover:scale-105 sm:flex',
                isHome ? 'bg-brand-700 text-white' : 'bg-white text-brand-800',
              )}
            >
              {initials || 'M'}
            </Link>
          </div>
        </div>
      </header>

      {/* Network Offline Banner */}
      {!online && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-[12px] font-medium text-amber-900">
          {t('common.offlineNotice')}
        </div>
      )}

      {/* Scrollable Main Content Container */}
      <main className="animate-fade-slide mx-auto w-full max-w-5xl px-3.5 pb-[calc(5.75rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6 lg:pb-10">
        {children}
      </main>

      {/* Android-Style Fixed 5-Tab Bottom Navigation (< lg) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-1.5 pb-[calc(0.35rem+env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-6px_22px_rgba(8,107,80,0.08)] backdrop-blur-md lg:hidden"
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
                  'flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-center transition-colors active:scale-95',
                  active
                    ? 'bg-brand-50 text-brand-800'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
                )}
              >
                <div
                  className={cn(
                    'flex h-6 w-10 items-center justify-center rounded-full transition-colors',
                    active ? 'bg-brand-700 text-white shadow-2xs' : 'bg-transparent',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                </div>
                <span
                  className={cn(
                    'max-w-full truncate text-[10.5px] leading-tight',
                    active ? 'font-bold text-brand-800' : 'font-medium text-ink-secondary',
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
