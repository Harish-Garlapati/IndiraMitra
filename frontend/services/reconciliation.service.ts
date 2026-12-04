import { apiFetch, buildQuery } from '@/lib/api';
import type { ReconciliationExceptionItem, ReconciliationRunItem } from './types';

export interface RunReconciliationInput {
  periodStart: string;
  periodEnd: string;
}

export interface ResolveExceptionInput {
  status: 'RESOLVED' | 'ESCALATED';
  notes: string;
}

export const reconciliationService = {
  listRuns: () => apiFetch<ReconciliationRunItem[]>('/reconciliation/runs'),

  run: (payload: RunReconciliationInput) =>
    apiFetch<ReconciliationRunItem>('/reconciliation/runs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listExceptions: (status?: string) =>
    apiFetch<ReconciliationExceptionItem[]>(`/reconciliation/exceptions${buildQuery({ status })}`),

  resolveException: (id: number, payload: ResolveExceptionInput) =>
    apiFetch<ReconciliationExceptionItem>(`/reconciliation/exceptions/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
