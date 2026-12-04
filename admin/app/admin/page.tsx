import dynamic from 'next/dynamic';
import { LoadingState } from '@/components/ui/states';

const AdminDashboardView = dynamic(
  () => import('@/features/admin/dashboard/AdminDashboardView').then((m) => m.AdminDashboardView),
  { loading: () => <LoadingState /> },
);

export default function AdminOverviewPage() {
  return <AdminDashboardView />;
}
