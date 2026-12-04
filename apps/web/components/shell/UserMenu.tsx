'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Globe, LogOut, User as UserIcon } from 'lucide-react';
import { useAuth, useI18n } from '@/hooks';
import { StatusBadge } from '@/components/ui/badge';

export function UserMenu() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();

  if (!user) return null;

  const displayName = lang === 'te' && user.fullNameTe ? user.fullNameTe : user.fullName;
  const scopeLabel = user.scopes?.[0]?.scopeLevel || 'STATE';

  return (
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
  );
}
