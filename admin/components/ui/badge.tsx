import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  MinusCircle,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type BadgeSemantic = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const SEMANTIC_STYLES: Record<BadgeSemantic, string> = {
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
  warning: 'bg-amber-50 text-amber-800 border-amber-200/90',
  danger: 'bg-rose-50 text-rose-800 border-rose-200/90',
  info: 'bg-sky-50 text-sky-800 border-sky-200/90',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200/90',
};

const STATUS_TO_SEMANTIC: Record<string, BadgeSemantic> = {
  VERIFIED: 'success',
  ACTIVE: 'success',
  APPROVED: 'success',
  APPROVED_DEMO: 'success',
  PAID: 'success',
  CONFIRMED: 'success',
  COMPLETED: 'success',
  DELIVERED: 'success',
  RESOLVED: 'success',
  SYNCED: 'success',
  MATCHED: 'success',
  LOW: 'success',

  PENDING: 'warning',
  PENDING_SYNC: 'warning',
  SUBMITTED: 'warning',
  UNDER_REVIEW: 'warning',
  PARTIAL: 'warning',
  RECORDED_PENDING_CONFIRMATION: 'warning',
  UNVERIFIED: 'warning',
  OPEN: 'warning',
  MEDIUM: 'warning',
  RECONCILIATION_REQUIRED: 'warning',
  UNCONFIRMED: 'warning',
  REVERSED: 'warning',
  CASH_RECORDED: 'info',

  IN_PROGRESS: 'info',
  ASSIGNED: 'info',
  SANCTIONED: 'info',
  MOCK_SANDBOX: 'info',
  SCHEDULED: 'info',
  RURAL: 'info',
  URBAN: 'info',

  OVERDUE: 'danger',
  REJECTED: 'danger',
  FAILED: 'danger',
  CONFLICT: 'danger',
  ESCALATED: 'danger',
  HIGH: 'danger',
  CRITICAL: 'danger',
  AMOUNT_MISMATCH: 'danger',
  UNMATCHED: 'danger',
  UNMATCHED_PAYMENT: 'danger',
  DISPUTED: 'danger',

  INACTIVE: 'neutral',
  CLOSED: 'neutral',
  DEMO: 'neutral',
  CANCELLED: 'neutral',
};

function renderStatusIcon(semantic: BadgeSemantic, status: string) {
  if (status === 'MOCK_SANDBOX' || status === 'DEMO') {
    return <Info className="h-3 w-3 shrink-0" aria-hidden="true" />;
  }
  switch (semantic) {
    case 'success':
      return <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />;
    case 'warning':
      return <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />;
    case 'danger':
      return status === 'OVERDUE' || status === 'CONFLICT' || status === 'CRITICAL' ? (
        <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
      );
    case 'info':
      return <AlertTriangle className="h-3 w-3 shrink-0 hidden" aria-hidden="true" />;
    default:
      return <MinusCircle className="h-3 w-3 shrink-0" aria-hidden="true" />;
  }
}

export function StatusBadge({
  status,
  className,
  label,
}: {
  status: string;
  className?: string;
  label?: string;
}) {
  const semantic = STATUS_TO_SEMANTIC[status] || 'neutral';
  const displayLabel = label || status.replace(/_/g, ' ');

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap',
        SEMANTIC_STYLES[semantic],
        className,
      )}
    >
      {semantic === 'info' ? (
        <span className="h-1.5 w-1.5 rounded-full bg-sky-600 shrink-0" aria-hidden="true" />
      ) : (
        renderStatusIcon(semantic, status)
      )}
      <span>{displayLabel}</span>
    </span>
  );
}
