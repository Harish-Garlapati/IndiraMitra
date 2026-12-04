'use client';

import {
  Activity,
  Award,
  Banknote,
  BarChart3,
  Building2,
  CalendarCheck,
  CheckSquare,
  ClipboardCheck,
  CreditCard,
  FileSearch,
  FileText,
  Landmark,
  LayoutDashboard,
  Link2,
  MapPin,
  MessageSquareWarning,
  Network,
  Plug,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  UserCheck,
} from 'lucide-react';
import { AppShell, type NavItem } from '@/components/shell/AppShell';
import { usePathname } from 'next/navigation';

const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: '/admin', labelKey: 'nav.overview', fallbackLabel: 'Overview Dashboard', icon: LayoutDashboard, permission: 'dashboard:view', group: 'Command & Geography' },
  { href: '/admin/geography', labelKey: 'nav.geography', fallbackLabel: 'Geographical Management', icon: MapPin, permission: 'geography:read', group: 'Command & Geography' },
  { href: '/admin/organizations', labelKey: 'nav.organizations', fallbackLabel: 'Organization Management', icon: Network, permission: 'organization:read', group: 'Command & Geography' },

  { href: '/admin/shgs', labelKey: 'nav.shgs', fallbackLabel: 'SHG Registry', icon: Building2, permission: 'shg:read', group: 'SHGs & Operations' },
  { href: '/admin/members', labelKey: 'nav.members', fallbackLabel: 'Member Management', icon: Users, permission: 'member:read', group: 'SHGs & Operations' },
  { href: '/admin/meetings', labelKey: 'nav.meetings', fallbackLabel: 'Meetings & Attendance', icon: CalendarCheck, permission: 'meeting:read', group: 'SHGs & Operations' },
  { href: '/admin/field-staff', labelKey: 'nav.field', fallbackLabel: 'Field Staff & HRMS', icon: UserCheck, permission: 'field:read', group: 'SHGs & Operations' },
  { href: '/admin/inspections', labelKey: 'nav.inspections', fallbackLabel: 'Inspections & Audits', icon: ClipboardCheck, permission: 'field:read', group: 'SHGs & Operations' },

  { href: '/admin/savings', labelKey: 'nav.savings', fallbackLabel: 'Savings & Accounting', icon: Banknote, permission: 'savings:read', group: 'Financial Engine' },
  { href: '/admin/loans', labelKey: 'nav.loans', fallbackLabel: 'Loan Management', icon: Landmark, permission: 'loan:read', group: 'Financial Engine' },
  { href: '/admin/emi', labelKey: 'nav.emi', fallbackLabel: 'EMI Monitoring', icon: Activity, permission: 'loan:read', group: 'Financial Engine' },
  { href: '/admin/payments', labelKey: 'nav.payments', fallbackLabel: 'Payments & Recon', icon: CreditCard, permission: 'payment:read', group: 'Financial Engine' },
  { href: '/admin/bank-linkage', labelKey: 'nav.bankLinkage', fallbackLabel: 'Bank Linkage', icon: Link2, permission: 'shg:read', group: 'Financial Engine' },

  { href: '/admin/schemes', labelKey: 'nav.schemes', fallbackLabel: 'Government Schemes', icon: FileText, permission: 'scheme:read', group: 'Programs & Enterprise' },
  { href: '/admin/businesses', labelKey: 'nav.businesses', fallbackLabel: 'SHG Business & Market', icon: ShoppingBag, permission: 'business:read', group: 'Programs & Enterprise' },
  { href: '/admin/training', labelKey: 'nav.training', fallbackLabel: 'Training & Certification', icon: Award, permission: 'training:read', group: 'Programs & Enterprise' },

  { href: '/admin/grievances', labelKey: 'nav.grievances', fallbackLabel: 'Grievance Management', icon: MessageSquareWarning, permission: 'grievance:read', group: 'Governance & Platform' },
  { href: '/admin/approvals', labelKey: 'nav.approvals', fallbackLabel: 'Approvals (Maker-Checker)', icon: CheckSquare, permission: 'approval:read', group: 'Governance & Platform' },
  { href: '/admin/mis', labelKey: 'nav.mis', fallbackLabel: 'MIS & Analytics', icon: BarChart3, permission: 'report:read', group: 'Governance & Platform' },
  { href: '/admin/integrations', labelKey: 'nav.integrations', fallbackLabel: 'Integrations', icon: Plug, permission: 'integration:read', group: 'Governance & Platform' },
  { href: '/admin/users', labelKey: 'nav.users', fallbackLabel: 'Users & Permissions', icon: ShieldCheck, permission: 'user:read', group: 'Governance & Platform' },
  { href: '/admin/audit', labelKey: 'nav.audit', fallbackLabel: 'Audit Logs', icon: FileSearch, permission: 'audit:read', group: 'Governance & Platform' },
  { href: '/admin/settings', labelKey: 'nav.settings', fallbackLabel: 'System Settings', icon: Settings, permission: 'settings:manage', group: 'Governance & Platform' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const current = ADMIN_NAV_ITEMS.find((i) => i.href === pathname) || ADMIN_NAV_ITEMS[0];

  return (
    <AppShell title={current.fallbackLabel} navItems={ADMIN_NAV_ITEMS} portalLabel="Admin Command">
      <div className="mx-auto max-w-[1440px]">{children}</div>
    </AppShell>
  );
}
