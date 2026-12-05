'use client';

import React from 'react';
import { FieldAppShell } from '@/features/field/FieldAppShell';

export default function FieldLayout({ children }: { children: React.ReactNode }) {
  return <FieldAppShell>{children}</FieldAppShell>;
}
