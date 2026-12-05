import { notFound } from 'next/navigation';
import { MemberPortal, type MemberSection } from '@/features/member/MemberPortal';

const VALID_SECTIONS: MemberSection[] = [
  'shg',
  'savings',
  'services',
  'loans',
  'payments',
  'meetings',
  'schemes',
  'business',
  'training',
  'grievances',
  'notifications',
  'profile',
  'privacy',
  'settings',
  'help',
];

export default async function MemberSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!VALID_SECTIONS.includes(section as MemberSection)) {
    notFound();
  }
  return <MemberPortal section={section as MemberSection} />;
}
