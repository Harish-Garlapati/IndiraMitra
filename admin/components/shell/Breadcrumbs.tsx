'use client';

import React from 'react';
import { ChevronRight } from 'lucide-react';

export function Breadcrumbs({ portalLabel, title }: { portalLabel: string; title: string }) {
  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 whitespace-nowrap text-[12px] text-ink-muted sm:flex min-w-0"
      >
        <span className="shrink-0">{portalLabel}</span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-line-strong" aria-hidden="true" />
        <span className="truncate font-semibold text-ink-primary">{title}</span>
      </nav>
      <span className="truncate text-[14px] font-semibold text-ink-primary sm:hidden">{title}</span>
    </>
  );
}
