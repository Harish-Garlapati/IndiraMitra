'use client';

import {
  CheckSquare,
  ClipboardCheck,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { AppShell, NavItem } from '@/components/shell/app-shell';

const FIELD_NAV_ITEMS: NavItem[] = [
  { href: '/field', labelKey: 'nav.field', fallbackLabel: 'Field Workspace', icon: MapPin, group: 'Field Operations' },
  { href: '/field#visits', labelKey: 'nav.inspections', fallbackLabel: 'Visits & Checklists', icon: ClipboardCheck, group: 'Field Operations' },
  { href: '/field#sync', labelKey: 'nav.payments', fallbackLabel: 'Offline Sync Queue', icon: RefreshCw, group: 'Synchronization' },
  { href: '/field#tasks', labelKey: 'nav.meetings', fallbackLabel: 'Follow-up Tasks', icon: CheckSquare, group: 'Synchronization' },
];

export default function FieldLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell title="Field Workspace" navItems={FIELD_NAV_ITEMS} portalLabel="Field PWA">
      {children}
    </AppShell>
  );
}
