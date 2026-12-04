'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import type { PermissionCode } from '@sakhisetu/shared-types';
import { useAuth, useI18n } from '@/hooks';
import { cn } from '@/lib/utils';

export interface NavItem {
  href: string;
  labelKey: string;
  fallbackLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: PermissionCode;
  group?: string;
}

export function SidebarNav({
  navItems,
  portalLabel,
  sidebarOpen,
  collapsed,
  onCloseMobileMenu,
}: {
  navItems: NavItem[];
  portalLabel: string;
  sidebarOpen: boolean;
  collapsed: boolean;
  onCloseMobileMenu: () => void;
}) {
  const pathname = usePathname();
  const { hasPermission } = useAuth();
  const { t } = useI18n();

  const visibleNav = navItems.filter((item) => !item.permission || hasPermission(item.permission));

  const groupedNav = visibleNav.reduce<{ group: string; items: NavItem[] }[]>((acc, item) => {
    const groupName = item.group || '';
    const existing = acc.find((g) => g.group === groupName);
    if (existing) existing.items.push(item);
    else acc.push({ group: groupName, items: [item] });
    return acc;
  }, []);

  return (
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
          onClick={onCloseMobileMenu}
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
                  onClick={onCloseMobileMenu}
                  className={cn(
                    'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors duration-150',
                    collapsed && 'lg:justify-center lg:px-0',
                    active
                      ? 'bg-ink-primary text-white shadow-xs'
                      : 'text-ink-secondary hover:bg-surface-muted hover:text-ink-primary',
                  )}
                >
                  <Icon
                    className={cn('h-4 w-4 shrink-0', active ? 'text-emerald-400' : 'text-ink-muted')}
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

      {/* Workspace Switcher Footer */}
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
  );
}
