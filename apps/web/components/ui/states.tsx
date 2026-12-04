import * as React from 'react';
import { AlertCircle, Inbox } from 'lucide-react';
import { Button } from './button';

export function LoadingState({ message = 'Loading live database records...' }: { message?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-3 rounded-xl border border-line bg-surface p-6 shadow-xs"
    >
      <div className="flex items-center gap-3">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-brand-700 border-t-transparent" />
        <p className="text-[13px] font-medium text-ink-secondary">{message}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
        <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
        <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
      </div>
      <div className="space-y-2 pt-2">
        <div className="h-9 animate-pulse rounded-md bg-surface-subtle" />
        <div className="h-9 animate-pulse rounded-md bg-surface-subtle" />
        <div className="h-9 animate-pulse rounded-md bg-surface-subtle" />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface py-12 px-4 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted text-ink-secondary">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h4 className="mt-3 text-[14px] font-semibold text-ink-primary">{title}</h4>
      <p className="mt-1 max-w-md text-[13px] text-ink-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/60 py-10 px-4 text-center"
    >
      <AlertCircle className="h-6 w-6 text-rose-700" aria-hidden="true" />
      <p className="mt-2 text-[14px] font-semibold text-rose-900">Unable to load records</p>
      <p className="mt-1 max-w-md text-[13px] text-rose-700">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-3">
          Retry
        </Button>
      )}
    </div>
  );
}
