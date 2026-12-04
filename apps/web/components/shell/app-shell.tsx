'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Globe,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldAlert,
  User as UserIcon,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';

export interface NavItem {
  href: string;
  labelKey: string;
  fallbackLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
  group?: string;
}

export function AppShell({
  title,
  navItems,
  portalLabel,
  children,
}: {
  title: string;
  navItems: NavItem[];
  portalLabel: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout, hasPermission } = useAuth();
  const { lang, setLang, t } = useI18n();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [online, setOnline] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<
    { id: number; title: string; titleTe?: string | null; message: string; isRead: boolean }[]
  >([]);

  useEffect(() => {
    setOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ items: typeof notifs; unreadCount: number }>('/notifications')
      .then((d) => {
        setNotifs(d.items || []);
        setUnreadCount(d.unreadCount || 0);
      })
      .catch(() => undefined);
  }, [user]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    if (pathname.startsWith('/admin')) {
      router.push(`/admin/shgs?search=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      router.push(`/member?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  const handleMarkAllRead = async () => {
    await apiFetch('/notifications/read-all', { method: 'POST' }).catch(() => undefined);
    setNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const visibleNav = navItems.filter((item) => !item.permission || hasPermission(item.permission as never));

  // Group navigation items while preserving order
  const groupedNav = visibleNav.reduce<{ group: string; items: NavItem[] }[]>((acc, item) => {
    const groupName = item.group || '';
    const existing = acc.find((g) => g.group === groupName);
    if (existing) existing.items.push(item);
    else acc.push({ group: groupName, items: [item] });
    return acc;
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="text-center">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-brand-700 border-t-transparent" />
          <p className="mt-3 text-[13px] font-medium text-ink-secondary">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const displayName = lang === 'te' && user.fullNameTe ? user.fullNameTe : user.fullName;
  const scopeLabel = user.scopes?.[0]?.scopeLevel || 'STATE';

  return (
    <div className="min-h-screen bg-canvas">
      {/* Subtle Prototype & Governance Notice */}
      <div className="border-b border-amber-200/80 bg-amber-50/75 px-3 py-1.5 text-center text-[11px] font-medium text-amber-900">
        <ShieldAlert className="mr-1.5 inline h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
        <span>{t('demo.banner')}</span>
      </div>

      <div className="flex min-h-[calc(100vh-29px)]">
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-ink-primary/35 backdrop-blur-[1px] lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          aria-label="Primary Sidebar Navigation"
          className={cn(
            'fixed inset-y-0 left-0 z-50 flex-col border-r border-line bg-surface transition-all duration-150 lg:static lg:flex',
            sidebarOpen ? 'flex w-64 translate-x-0' : 'hidden',
            collapsed ? 'lg:w-[70px]' : 'lg:w-64',
          )}
        >
          <div className="flex h-14 items-center justify-between border-b border-line px-3.5">
            <Link href="/" className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-[12px] font-bold tracking-tight text-white shadow-xs">
                SS
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold tracking-tight text-ink-primary">
                    {t('app.name')}
                  </p>
                  <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-brand-700">
                    {portalLabel}
                  </p>
                </div>
              )}
            </Link>
            <button
              type="button"
              aria-label="Close navigation drawer"
              className="rounded-md p-1.5 text-ink-muted hover:bg-surface-muted lg:hidden"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
            {groupedNav.map((section) => (
              <div key={section.group || 'default'} className="space-y-0.5">
                {section.group && !collapsed && (
                  <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {section.group}
                  </p>
                )}
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === '/admin' || item.href === '/member' || item.href === '/field'
                      ? pathname === item.href
                      : pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? t(item.labelKey, item.fallbackLabel) : undefined}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors duration-150',
                        collapsed && 'lg:justify-center lg:px-0',
                        active
                          ? 'bg-ink-primary text-white shadow-xs'
                          : 'text-ink-secondary hover:bg-surface-muted hover:text-ink-primary',
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          active ? 'text-emerald-400' : 'text-ink-muted',
                        )}
                        aria-hidden="true"
                      />
                      {!collapsed && (
                        <span className="truncate">{t(item.labelKey, item.fallbackLabel)}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Portal Switcher Footer */}
          {!collapsed && (
            <div className="border-t border-line bg-surface-subtle/70 p-3 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Workspace Switcher
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(hasPermission('user:read') ||
                  hasPermission('shg:verify') ||
                  hasPermission('payment:reconcile')) && (
                  <Link
                    href="/admin"
                    className={cn(
                      'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors',
                      pathname.startsWith('/admin')
                        ? 'border-brand-700 bg-brand-50 text-brand-800'
                        : 'border-line-strong bg-surface text-ink-secondary hover:border-brand-600',
                    )}
                  >
                    Admin
                  </Link>
                )}
                {(hasPermission('field:sync') || hasPermission('field:read')) && (
                  <Link
                    href="/field"
                    className={cn(
                      'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors',
                      pathname.startsWith('/field')
                        ? 'border-brand-700 bg-brand-50 text-brand-800'
                        : 'border-line-strong bg-surface text-ink-secondary hover:border-brand-600',
                    )}
                  >
                    Field PWA
                  </Link>
                )}
                <Link
                  href="/member"
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors',
                    pathname.startsWith('/member')
                      ? 'border-brand-700 bg-brand-50 text-brand-800'
                      : 'border-line-strong bg-surface text-ink-secondary hover:border-brand-600',
                  )}
                >
                  Member App
                </Link>
              </div>
            </div>
          )}
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                className="rounded-md border border-line-strong p-1.5 text-ink-secondary hover:bg-surface-subtle lg:hidden"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>

              <button
                type="button"
                className="hidden rounded-md p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink-primary lg:inline-flex"
                onClick={() => setCollapsed((c) => !c)}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>

              <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 whitespace-nowrap text-[12px] text-ink-muted sm:flex min-w-0">
                <span className="shrink-0">{portalLabel}</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-line-strong" aria-hidden="true" />
                <span className="truncate font-semibold text-ink-primary">{title}</span>
              </nav>
              <span className="truncate text-[14px] font-semibold text-ink-primary sm:hidden">
                {title}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <form onSubmit={handleSearch} className="relative hidden lg:block">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search SHGs or members..."
                  aria-label="Global search"
                  className="h-8 w-44 rounded-md border border-line-strong bg-surface-subtle pl-8 pr-3 text-[12px] text-ink-primary placeholder:text-ink-muted transition-colors focus:w-56 focus:border-brand-700 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 xl:w-52"
                />
              </form>

              <span
                className={cn(
                  'hidden items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium xl:inline-flex',
                  online
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-800',
                )}
              >
                {online ? (
                  <Wifi className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{online ? t('common.online') : t('common.offline')}</span>
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setLang(lang === 'en' ? 'te' : 'en')}
                aria-label="Switch Language"
                title="Switch Language (English / Telugu)"
              >
                <Globe className="h-3.5 w-3.5 text-ink-muted" />
                <span>{lang === 'en' ? 'TE' : 'EN'}</span>
              </Button>

              {/* Notifications Popover */}
              <div className="relative">
                <Button
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative"
                >
                  <Bell className="h-4 w-4 text-ink-secondary" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-700 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Button>

                {notifOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-line bg-surface p-3.5 shadow-elevated">
                    <div className="mb-2.5 flex items-center justify-between border-b border-line pb-2">
                      <span className="text-[13px] font-semibold text-ink-primary">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-[11px] font-medium text-brand-700 hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-64 space-y-2 overflow-y-auto">
                      {notifs.length === 0 ? (
                        <p className="py-6 text-center text-[12px] text-ink-muted">
                          No notifications
                        </p>
                      ) : (
                        notifs.map((n) => (
                          <div
                            key={n.id}
                            className={cn(
                              'rounded-lg border p-2.5 text-[12px]',
                              n.isRead
                                ? 'border-line bg-surface'
                                : 'border-emerald-200 bg-emerald-50/50',
                            )}
                          >
                            <p className="font-semibold text-ink-primary">
                              {lang === 'te' && n.titleTe ? n.titleTe : n.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-ink-secondary">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile Dropdown */}
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-md border border-line-strong bg-surface px-2.5 py-1 text-left transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30"
                  >
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-700 text-[11px] font-semibold text-white">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                    <div className="hidden sm:block text-left">
                      <p className="max-w-[130px] truncate text-[12px] font-semibold leading-none text-ink-primary">
                        {displayName}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-none text-ink-muted">
                        {user.roles[0]?.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
                  </button>
                </DropdownMenu.Trigger>

                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="end"
                    sideOffset={6}
                    className="z-50 w-64 rounded-xl border border-line bg-surface p-2 shadow-elevated"
                  >
                    <div className="border-b border-line px-2.5 py-2 mb-1.5">
                      <p className="text-[13px] font-semibold text-ink-primary">{displayName}</p>
                      <p className="font-mono text-[11px] text-ink-muted">@{user.username}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <StatusBadge
                          status="ACTIVE"
                          label={user.roles[0]?.replace(/_/g, ' ') || 'USER'}
                        />
                        <StatusBadge status="DEMO" label={`Scope: ${scopeLabel}`} />
                      </div>
                    </div>

                    <DropdownMenu.Item
                      onSelect={() => setLang(lang === 'en' ? 'te' : 'en')}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-[13px] text-ink-primary outline-none hover:bg-surface-muted"
                    >
                      <span className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-ink-muted" />
                        Language
                      </span>
                      <span className="text-[11px] font-semibold text-brand-700">
                        {lang === 'en' ? 'English → తెలుగు' : 'తెలుగు → English'}
                      </span>
                    </DropdownMenu.Item>

                    {pathname.startsWith('/member') && (
                      <DropdownMenu.Item
                        onSelect={() => router.push('/member/profile')}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[13px] text-ink-primary outline-none hover:bg-surface-muted"
                      >
                        <UserIcon className="h-3.5 w-3.5 text-ink-muted" />
                        Profile &amp; DPDP Consent
                      </DropdownMenu.Item>
                    )}

                    <DropdownMenu.Separator className="my-1.5 h-px bg-line" />

                    <DropdownMenu.Item
                      onSelect={async () => {
                        await logout();
                        router.push('/login');
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[13px] font-medium text-rose-700 outline-none hover:bg-rose-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      {t('common.logout')}
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-7">{children}</main>
        </div>
      </div>
    </div>
  );
}
