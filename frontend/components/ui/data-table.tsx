import * as React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, formatCurrencyINR } from '@/lib/utils';
import { Button } from './button';

export function TableContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('w-full max-w-full min-w-0 overflow-hidden rounded-xl border border-line bg-surface shadow-xs', className)}>
      <div className="w-full overflow-x-auto">{children}</div>
    </div>
  );
}

export function Table({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <table className={cn('w-full border-collapse text-left text-[13px]', className)} {...props} />
  );
}

export function TableHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn('border-b border-line bg-surface-subtle text-[12px] font-medium text-ink-secondary', className)}
      {...props}
    />
  );
}

export function TableBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-line/80 bg-surface', className)} {...props} />;
}

export function TableRow({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn('transition-colors duration-100 hover:bg-surface-subtle/70', className)}
      {...props}
    />
  );
}

export function TableHead({
  className,
  align = 'left',
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement> & { align?: 'left' | 'right' }) {
  return (
    <th
      className={cn(
        'whitespace-nowrap px-4 py-3 font-medium text-ink-secondary',
        align === 'right' ? 'text-right' : 'text-left',
        className,
      )}
      {...props}
    />
  );
}

export function SortableHead({
  label,
  active,
  direction,
  onClick,
  align = 'left',
}: {
  label: string;
  active?: boolean;
  direction?: 'asc' | 'desc';
  onClick: () => void;
  align?: 'left' | 'right';
}) {
  return (
    <TableHead align={align}>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'inline-flex items-center gap-1 font-medium hover:text-ink-primary transition-colors',
          align === 'right' && 'flex-row-reverse',
        )}
      >
        <span>{label}</span>
        {active ? (
          direction === 'asc' ? (
            <ArrowUp className="h-3.5 w-3.5 text-brand-700" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5 text-brand-700" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-50" />
        )}
      </button>
    </TableHead>
  );
}

export function TableCell({
  className,
  align = 'left',
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement> & { align?: 'left' | 'right' }) {
  return (
    <td
      className={cn(
        'px-4 py-3 align-middle text-[13px] text-ink-primary',
        align === 'right' ? 'text-right' : 'text-left',
        className,
      )}
      {...props}
    />
  );
}

export function TableMoneyCell({
  amount,
  tone = 'default',
  className,
}: {
  amount: string | number | null | undefined;
  tone?: 'default' | 'positive' | 'warning' | 'danger';
  className?: string;
}) {
  const toneClass = {
    default: 'text-ink-primary',
    positive: 'text-brand-700',
    warning: 'text-saffron-700',
    danger: 'text-rose-700',
  }[tone];

  return (
    <TableCell
      align="right"
      className={cn(
        'font-display text-[13.5px] font-bold tabular-nums whitespace-nowrap',
        toneClass,
        className,
      )}
    >
      {formatCurrencyINR(amount)}
    </TableCell>
  );
}

export function TablePagination({
  page,
  totalPages,
  totalItems,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3 text-[12px] text-ink-secondary">
      <span>
        Page <strong className="text-ink-primary">{page}</strong> of{' '}
        <strong className="text-ink-primary">{totalPages}</strong> ({totalItems} records)
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
