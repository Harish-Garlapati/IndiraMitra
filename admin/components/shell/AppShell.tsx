'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { useAuth, useI18n } from '@/hooks';
import { SidebarNav, type NavItem } from './SidebarNav';
import { HeaderBar } from './HeaderBar';

export type { NavItem };

const NON_ADMIN_ROLES = new Set([
  'SHG_MEMBER',
  'SHG_PRESIDENT',
  'SHG_SECRETARY',
  'SHG_TREASURER',
  'FIELD_OFFICER',
  'CRP',
]);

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
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { t } = useI18n();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isAuthorizedAdmin =
    Boolean(user) && !user!.roles.every((r) => NON_ADMIN_ROLES.has(r));

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    } else if (!loading && user && !isAuthorizedAdmin) {
      logout().finally(() => router.replace('/login'));
    }
  }, [loading, user, isAuthorizedAdmin, logout, router]);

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

  if (!user || !isAuthorizedAdmin) return null;

  return (
    <div className="min-h-screen bg-canvas">
      {/* Prototype & Governance Notice */}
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

        <SidebarNav
          navItems={navItems}
          portalLabel={portalLabel}
          sidebarOpen={sidebarOpen}
          collapsed={collapsed}
          onCloseMobileMenu={() => setSidebarOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
          <HeaderBar
            portalLabel={portalLabel}
            title={title}
            collapsed={collapsed}
            onOpenMobileMenu={() => setSidebarOpen(true)}
            onToggleCollapse={() => setCollapsed((c) => !c)}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-7">{children}</main>
        </div>
      </div>
    </div>
  );
}
