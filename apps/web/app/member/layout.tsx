'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Award,
  Banknote,
  Bell,
  Building2,
  Calendar,
  CreditCard,
  FileText,
  Home,
  Landmark,
  MessageSquareWarning,
  ShoppingBag,
  User,
} from 'lucide-react';
import { AppShell, NavItem } from '@/components/shell/app-shell';
import { cn } from '@/lib/utils';

const MEMBER_NAV_ITEMS: NavItem[] = [
  { href: '/member', labelKey: 'member.home', fallbackLabel: 'Home', icon: Home, group: 'Member Portal' },
  { href: '/member/shg', labelKey: 'member.myShg', fallbackLabel: 'My SHG', icon: Building2, group: 'Member Portal' },
  { href: '/member/savings', labelKey: 'member.savings', fallbackLabel: 'Savings', icon: Banknote, group: 'Financials' },
  { href: '/member/loans', labelKey: 'member.loans', fallbackLabel: 'Loans', icon: Landmark, group: 'Financials' },
  { href: '/member/payments', labelKey: 'member.payments', fallbackLabel: 'Payments', icon: CreditCard, group: 'Financials' },
  { href: '/member/meetings', labelKey: 'member.meetings', fallbackLabel: 'Meetings', icon: Calendar, group: 'Group & Programs' },
  { href: '/member/schemes', labelKey: 'member.schemes', fallbackLabel: 'Schemes', icon: FileText, group: 'Group & Programs' },
  { href: '/member/business', labelKey: 'member.business', fallbackLabel: 'Business', icon: ShoppingBag, group: 'Group & Programs' },
  { href: '/member/training', labelKey: 'member.training', fallbackLabel: 'Training', icon: Award, group: 'Group & Programs' },
  { href: '/member/grievances', labelKey: 'member.grievances', fallbackLabel: 'Grievances', icon: MessageSquareWarning, group: 'Account & Support' },
  { href: '/member/notifications', labelKey: 'member.notifications', fallbackLabel: 'Notifications', icon: Bell, group: 'Account & Support' },
  { href: '/member/profile', labelKey: 'member.profile', fallbackLabel: 'Profile', icon: User, group: 'Account & Support' },
];

const MOBILE_BOTTOM_TABS = [
  { href: '/member', label: 'Home', icon: Home },
  { href: '/member/savings', label: 'Savings', icon: Banknote },
  { href: '/member/loans', label: 'Loans', icon: Landmark },
  { href: '/member/meetings', label: 'Meetings', icon: Calendar },
  { href: '/member/grievances', label: 'Help', icon: MessageSquareWarning },
];

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const current = MEMBER_NAV_ITEMS.find((i) => i.href === pathname) || MEMBER_NAV_ITEMS[0];

  return (
    <AppShell title={current.fallbackLabel} navItems={MEMBER_NAV_ITEMS} portalLabel="Member PWA">
      <div className="pb-20 lg:pb-0">{children}</div>

      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-line bg-surface/95 px-2 py-1.5 backdrop-blur lg:hidden"
      >
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                'flex min-w-[56px] flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors',
                active ? 'bg-brand-50 text-brand-700' : 'text-ink-secondary hover:text-ink-primary',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </AppShell>
  );
}
