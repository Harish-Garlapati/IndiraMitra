import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { LoadingState } from '@/components/ui/states';

const loading = () => <LoadingState />;

const SECTION_COMPONENTS = {
  geography: dynamic(
    () => import('@/features/admin/geography/AdminGeographyView').then((m) => m.AdminGeographyView),
    { loading },
  ),
  organizations: dynamic(
    () =>
      import('@/features/admin/organizations/AdminOrganizationsView').then(
        (m) => m.AdminOrganizationsView,
      ),
    { loading },
  ),
  shgs: dynamic(
    () => import('@/features/admin/shgs/AdminShgsView').then((m) => m.AdminShgsView),
    { loading },
  ),
  members: dynamic(
    () => import('@/features/admin/members/AdminMembersView').then((m) => m.AdminMembersView),
    { loading },
  ),
  meetings: dynamic(
    () => import('@/features/admin/meetings/AdminMeetingsView').then((m) => m.AdminMeetingsView),
    { loading },
  ),
  savings: dynamic(
    () => import('@/features/admin/savings/AdminSavingsView').then((m) => m.AdminSavingsView),
    { loading },
  ),
  loans: dynamic(
    () => import('@/features/admin/loans/AdminLoansView').then((m) => m.AdminLoansView),
    { loading },
  ),
  emi: dynamic(
    () => import('@/features/admin/loans/AdminEmiView').then((m) => m.AdminEmiView),
    { loading },
  ),
  payments: dynamic(
    () => import('@/features/admin/payments/AdminPaymentsView').then((m) => m.AdminPaymentsView),
    { loading },
  ),
  'bank-linkage': dynamic(
    () =>
      import('@/features/admin/bank-linkage/AdminBankLinkageView').then(
        (m) => m.AdminBankLinkageView,
      ),
    { loading },
  ),
  schemes: dynamic(
    () => import('@/features/admin/schemes/AdminSchemesView').then((m) => m.AdminSchemesView),
    { loading },
  ),
  businesses: dynamic(
    () =>
      import('@/features/admin/businesses/AdminBusinessesView').then(
        (m) => m.AdminBusinessesView,
      ),
    { loading },
  ),
  training: dynamic(
    () => import('@/features/admin/training/AdminTrainingView').then((m) => m.AdminTrainingView),
    { loading },
  ),
  'field-staff': dynamic(
    () =>
      import('@/features/admin/field-staff/AdminFieldStaffView').then(
        (m) => m.AdminFieldStaffView,
      ),
    { loading },
  ),
  inspections: dynamic(
    () =>
      import('@/features/admin/inspections/AdminInspectionsView').then(
        (m) => m.AdminInspectionsView,
      ),
    { loading },
  ),
  grievances: dynamic(
    () =>
      import('@/features/admin/grievances/AdminGrievancesView').then(
        (m) => m.AdminGrievancesView,
      ),
    { loading },
  ),
  approvals: dynamic(
    () =>
      import('@/features/admin/approvals/AdminApprovalsView').then((m) => m.AdminApprovalsView),
    { loading },
  ),
  mis: dynamic(
    () => import('@/features/admin/reports/AdminMisView').then((m) => m.AdminMisView),
    { loading },
  ),
  integrations: dynamic(
    () =>
      import('@/features/admin/integrations/AdminIntegrationsView').then(
        (m) => m.AdminIntegrationsView,
      ),
    { loading },
  ),
  users: dynamic(
    () => import('@/features/admin/users/AdminUsersView').then((m) => m.AdminUsersView),
    { loading },
  ),
  audit: dynamic(
    () => import('@/features/admin/audit/AdminAuditView').then((m) => m.AdminAuditView),
    { loading },
  ),
  settings: dynamic(
    () => import('@/features/admin/settings/AdminSettingsView').then((m) => m.AdminSettingsView),
    { loading },
  ),
} as const;

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const Component = SECTION_COMPONENTS[section as keyof typeof SECTION_COMPONENTS];
  if (!Component) {
    notFound();
  }
  return <Component />;
}
