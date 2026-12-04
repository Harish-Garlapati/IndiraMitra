import { notFound } from 'next/navigation';
import {
  AdminGeographyView,
  AdminMeetingsView,
  AdminMembersView,
  AdminOrganizationsView,
  AdminShgsView,
} from '@/features/admin/admin-core-views';
import {
  AdminBankLinkageView,
  AdminEmiView,
  AdminLoansView,
  AdminPaymentsView,
  AdminSavingsView,
} from '@/features/admin/admin-finance-views';
import {
  AdminApprovalsView,
  AdminBusinessesView,
  AdminFieldStaffView,
  AdminGrievancesView,
  AdminInspectionsView,
  AdminSchemesView,
  AdminTrainingView,
} from '@/features/admin/admin-operations-views';
import {
  AdminAuditView,
  AdminIntegrationsView,
  AdminMisView,
  AdminSettingsView,
  AdminUsersView,
} from '@/features/admin/admin-governance-views';

export default function AdminSectionPage({ params }: { params: { section: string } }) {
  switch (params.section) {
    case 'geography':
      return <AdminGeographyView />;
    case 'organizations':
      return <AdminOrganizationsView />;
    case 'shgs':
      return <AdminShgsView />;
    case 'members':
      return <AdminMembersView />;
    case 'meetings':
      return <AdminMeetingsView />;
    case 'savings':
      return <AdminSavingsView />;
    case 'loans':
      return <AdminLoansView />;
    case 'emi':
      return <AdminEmiView />;
    case 'payments':
      return <AdminPaymentsView />;
    case 'bank-linkage':
      return <AdminBankLinkageView />;
    case 'schemes':
      return <AdminSchemesView />;
    case 'businesses':
      return <AdminBusinessesView />;
    case 'training':
      return <AdminTrainingView />;
    case 'field-staff':
      return <AdminFieldStaffView />;
    case 'inspections':
      return <AdminInspectionsView />;
    case 'grievances':
      return <AdminGrievancesView />;
    case 'approvals':
      return <AdminApprovalsView />;
    case 'mis':
      return <AdminMisView />;
    case 'integrations':
      return <AdminIntegrationsView />;
    case 'users':
      return <AdminUsersView />;
    case 'audit':
      return <AdminAuditView />;
    case 'settings':
      return <AdminSettingsView />;
    default:
      notFound();
  }
}
