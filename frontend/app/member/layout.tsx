'use client';

import React from 'react';
import { MemberAppShell } from '@/features/member/components/MemberAppShell';

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return <MemberAppShell>{children}</MemberAppShell>;
}
