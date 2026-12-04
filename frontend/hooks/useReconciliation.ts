'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  reconciliationService,
  type ResolveExceptionInput,
  type RunReconciliationInput,
} from '@/services';
import { queryKeys } from './query-keys';
import { useToast } from './useToast';

export function useReconciliationRuns(enabled = true) {
  return useQuery({
    queryKey: queryKeys.reconciliation.runs(),
    queryFn: () => reconciliationService.listRuns(),
    staleTime: 20_000,
    enabled,
  });
}

export function useReconciliationExceptions(status?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.reconciliation.exceptions(status),
    queryFn: () => reconciliationService.listExceptions(status),
    staleTime: 20_000,
    enabled,
  });
}

export function useRunReconciliation() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: RunReconciliationInput) => reconciliationService.run(payload),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Reconciliation Completed' });
      qc.invalidateQueries({ queryKey: queryKeys.reconciliation.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useResolveReconciliationException() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ResolveExceptionInput }) =>
      reconciliationService.resolveException(id, payload),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Exception Resolved' });
      qc.invalidateQueries({ queryKey: queryKeys.reconciliation.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}
