import * as React from 'react';
import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from './card';
import { cn } from '@/lib/utils';

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'emerald',
  badge,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'emerald' | 'navy' | 'amber' | 'rose' | 'sky';
  badge?: React.ReactNode;
}) {
  const toneMap = {
    emerald: 'bg-brand-50 text-brand-700 border-brand-200',
    navy: 'bg-[#f2eee5] text-ink-primary border-line',
    amber: 'bg-saffron-50 text-saffron-700 border-saffron-200',
    rose: 'bg-rose-50 text-rose-700 border-rose-100',
    sky: 'bg-brand-50 text-brand-700 border-brand-100',
  };

  return (
    <Card className="transition-shadow duration-150 hover:shadow-elevated">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2.5">
          <p className="min-w-0 truncate text-[12px] font-medium text-ink-secondary">{title}</p>
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
              toneMap[tone],
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-2 truncate font-display text-[21px] font-extrabold leading-tight tracking-tight text-ink-primary tabular-nums sm:text-[22px]">
          {value}
        </p>
        {subtitle && (
          <p className="mt-1.5 truncate text-[12px] text-ink-muted">{subtitle}</p>
        )}
        {badge && <div className="mt-3 border-t border-line/70 pt-2.5">{badge}</div>}
      </CardContent>
    </Card>
  );
}
