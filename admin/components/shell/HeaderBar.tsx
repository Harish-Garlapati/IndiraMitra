'use client';

import React from 'react';
import { Globe, Menu, PanelLeftClose, PanelLeftOpen, Wifi, WifiOff } from 'lucide-react';
import { useI18n, useOnlineStatus } from '@/hooks';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Breadcrumbs } from './Breadcrumbs';
import { GlobalSearch } from './GlobalSearch';
import { NotificationBell } from './NotificationBell';
import { UserMenu } from './UserMenu';

export function HeaderBar({
  portalLabel,
  title,
  collapsed,
  onOpenMobileMenu,
  onToggleCollapse,
}: {
  portalLabel: string;
  title: string;
  collapsed: boolean;
  onOpenMobileMenu: () => void;
  onToggleCollapse: () => void;
}) {
  const { lang, setLang, t } = useI18n();
  const online = useOnlineStatus();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          className="rounded-md border border-line-strong p-1.5 text-ink-secondary hover:bg-surface-subtle lg:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          type="button"
          className="hidden rounded-md p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink-primary lg:inline-flex"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        <Breadcrumbs portalLabel={portalLabel} title={title} />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <GlobalSearch />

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

        <NotificationBell />

        <UserMenu />
      </div>
    </header>
  );
}
