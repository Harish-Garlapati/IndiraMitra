'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { useMemberDashboard, useOnlineStatus } from '@/hooks';
import { ErrorState, LoadingState, SectionSkeleton } from '@/components/ui/states';
import type { MemberDashboardPayload } from '@/services';

export type MemberSection =
  | 'home'
  | 'shg'
  | 'savings'
  | 'services'
  | 'loans'
  | 'payments'
  | 'meetings'
  | 'schemes'
  | 'business'
  | 'training'
  | 'grievances'
  | 'notifications'
  | 'profile'
  | 'privacy'
  | 'settings'
  | 'help';

const PrivacySection = dynamic(
  () => import('./sections/MemberSupportViews').then((m) => m.PrivacySection),
  { ssr: false },
);
const SettingsSection = dynamic(
  () => import('./sections/MemberSupportViews').then((m) => m.SettingsSection),
  { ssr: false },
);
const HelpSection = dynamic(
  () => import('./sections/MemberSupportViews').then((m) => m.HelpSection),
  { ssr: false },
);

const loading = () => <SectionSkeleton />;

const HomeSection = dynamic(
  () => import('./sections/HomeSection').then((m) => m.HomeSection),
  { loading },
);
const ShgSection = dynamic(
  () => import('./sections/ShgSection').then((m) => m.ShgSection),
  { loading },
);
const ServicesSection = dynamic(
  () => import('./sections/ServicesSection').then((m) => m.ServicesSection),
  { loading },
);
const SavingsSection = dynamic(
  () => import('./sections/SavingsSection').then((m) => m.SavingsSection),
  { loading },
);
const LoansSection = dynamic(
  () => import('./sections/LoansSection').then((m) => m.LoansSection),
  { loading },
);
const PaymentsSection = dynamic(
  () => import('./sections/PaymentsSection').then((m) => m.PaymentsSection),
  { loading },
);
const MeetingsSection = dynamic(
  () => import('./sections/MeetingsSection').then((m) => m.MeetingsSection),
  { loading },
);
const SchemesSection = dynamic(
  () => import('./sections/SchemesSection').then((m) => m.SchemesSection),
  { loading },
);
const BusinessSection = dynamic(
  () => import('./sections/BusinessSection').then((m) => m.BusinessSection),
  { loading },
);
const TrainingSection = dynamic(
  () => import('./sections/TrainingSection').then((m) => m.TrainingSection),
  { loading },
);
const GrievancesSection = dynamic(
  () => import('./sections/GrievancesSection').then((m) => m.GrievancesSection),
  { loading },
);
const NotificationsSection = dynamic(
  () => import('./sections/NotificationsSection').then((m) => m.NotificationsSection),
  { loading },
);
const ProfileSection = dynamic(
  () => import('./sections/ProfileSection').then((m) => m.ProfileSection),
  { loading },
);

function renderMemberSection(section: MemberSection, data: MemberDashboardPayload) {
  switch (section) {
    case 'home':
      return <HomeSection data={data} />;
    case 'shg':
      return <ShgSection data={data} />;
    case 'services':
      return <ServicesSection data={data} />;
    case 'savings':
      return <SavingsSection data={data} />;
    case 'loans':
      return <LoansSection data={data} />;
    case 'payments':
      return <PaymentsSection data={data} />;
    case 'meetings':
      return <MeetingsSection data={data} />;
    case 'schemes':
      return <SchemesSection data={data} />;
    case 'business':
      return <BusinessSection />;
    case 'training':
      return <TrainingSection data={data} />;
    case 'grievances':
      return <GrievancesSection data={data} />;
    case 'notifications':
      return <NotificationsSection data={data} />;
    case 'profile':
      return <ProfileSection data={data} />;
    case 'privacy':
      return <PrivacySection data={data} />;
    case 'settings':
      return <SettingsSection />;
    case 'help':
      return <HelpSection />;
  }
}

export function MemberPortal({ section }: { section: MemberSection }) {
  const online = useOnlineStatus();
  const dashQuery = useMemberDashboard();

  if (dashQuery.isLoading) return <LoadingState />;
  if (dashQuery.isError || !dashQuery.data) {
    return (
      <ErrorState
        isOffline={!online}
        message={(dashQuery.error as Error)?.message || 'Failed to load member portal'}
        onRetry={() => void dashQuery.refetch()}
      />
    );
  }

  return <div className="mx-auto max-w-6xl space-y-6">{renderMemberSection(section, dashQuery.data)}</div>;
}
