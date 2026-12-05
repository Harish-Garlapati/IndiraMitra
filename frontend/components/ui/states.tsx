'use client';

import * as React from 'react';
import { AlertCircle, Inbox, RefreshCw, WifiOff } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { Button } from './button';

export function LoadingState({ message }: { message?: string }) {
  const { lang, t } = useI18n();
  const displayMessage =
    message || (lang === 'te' ? 'లైవ్ రికార్డులు లోడ్ అవుతున్నాయి...' : t('common.loading', 'Loading live records...'));

  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-3.5 rounded-2xl border border-line bg-surface p-5 shadow-card"
    >
      <div className="flex items-center gap-3">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-brand-700 border-t-transparent" />
        <p className="text-[13px] font-semibold text-ink-secondary">{displayMessage}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="h-20 animate-pulse rounded-2xl bg-brand-50/70" />
        <div className="h-20 animate-pulse rounded-2xl bg-brand-50/50" />
        <div className="h-20 animate-pulse rounded-2xl bg-saffron-50/60" />
      </div>
      <div className="space-y-2.5 pt-1">
        <div className="h-12 animate-pulse rounded-xl bg-surface-subtle" />
        <div className="h-12 animate-pulse rounded-xl bg-surface-subtle" />
        <div className="h-12 animate-pulse rounded-xl bg-surface-subtle" />
      </div>
    </div>
  );
}

export function SectionSkeleton() {
  const { t } = useI18n();
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t('common.loading', 'Loading view...')}
      className="space-y-3.5 rounded-2xl border border-line bg-surface p-5 shadow-card"
    >
      <div className="h-6 w-44 animate-pulse rounded-lg bg-brand-50/70" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 animate-pulse rounded-2xl bg-brand-50/60" />
        <div className="h-24 animate-pulse rounded-2xl bg-saffron-50/50" />
      </div>
      <div className="space-y-2.5">
        <div className="h-14 animate-pulse rounded-xl bg-surface-subtle" />
        <div className="h-14 animate-pulse rounded-xl bg-surface-subtle" />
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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface px-4 py-12 text-center shadow-2xs">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-ink-secondary">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h4 className="mt-3 font-display text-[15px] font-bold text-ink-primary">{title}</h4>
      <p className="mt-1 max-w-md text-[13px] text-ink-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  isOffline = false,
  retryLabel,
}: {
  message: string;
  onRetry?: () => void;
  isOffline?: boolean;
  retryLabel?: string;
}) {
  const { lang, t } = useI18n();
  const title = isOffline
    ? lang === 'te'
      ? 'మీరు ఆఫ్‌లైన్‌లో ఉన్నారు'
      : 'You are offline'
    : lang === 'te'
      ? 'వివరాలు లోడ్ చేయడంలో సమస్య'
      : 'Unable to load records';
  const desc = isOffline
    ? lang === 'te'
      ? 'ఈ స్క్రీన్ కాష్ చేయబడలేదు. దయచేసి ఇంటర్నెట్ ఆన్ చేసి మళ్లీ ప్రయత్నించండి.'
      : 'This view has not been cached for offline reading yet. Connect to the internet and tap Retry.'
    : message;

  return (
    <div
      role="alert"
      className={
        isOffline
          ? 'flex flex-col items-center justify-center rounded-2xl border border-saffron-200 bg-saffron-50/75 px-5 py-10 text-center'
          : 'flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/65 px-5 py-10 text-center'
      }
    >
      {isOffline ? (
        <WifiOff className="h-6 w-6 text-saffron-700" aria-hidden="true" />
      ) : (
        <AlertCircle className="h-6 w-6 text-rose-700" aria-hidden="true" />
      )}
      <p
        className={
          isOffline
            ? 'mt-2.5 font-display text-[15px] font-bold text-ink-primary'
            : 'mt-2.5 font-display text-[15px] font-bold text-rose-900'
        }
      >
        {title}
      </p>
      <p
        className={
          isOffline
            ? 'mt-1 max-w-md text-[13px] text-ink-secondary'
            : 'mt-1 max-w-md text-[13px] text-rose-700'
        }
      >
        {desc}
      </p>
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-4 min-h-[44px] rounded-xl bg-white px-4"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          {retryLabel || t('common.retry', 'Retry')}
        </Button>
      )}
    </div>
  );
}
