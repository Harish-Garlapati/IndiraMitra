import { notFound } from 'next/navigation';
import { MemberPortal, MemberSection } from '@/features/member/member-portal';

const VALID_SECTIONS: MemberSection[] = [
  'shg',
  'savings',
  'loans',
  'payments',
  'meetings',
  'schemes',
  'business',
  'training',
  'grievances',
  'notifications',
  'profile',
];

export default function MemberSectionPage({ params }: { params: { section: string } }) {
  if (!VALID_SECTIONS.includes(params.section as MemberSection)) {
    notFound();
  }
  return <MemberPortal section={params.section as MemberSection} />;
}
