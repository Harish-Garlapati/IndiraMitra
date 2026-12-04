'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  paymentsService,
  type CreatePaymentDto,
  type SandboxWebhookPayload,
} from '@/services';
import { queryKeys } from './query-keys';
import { useToast } from './useToast';

export function usePayments(status?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.payments.list(status),
    queryFn: () => paymentsService.list(status),
    staleTime: 15_000,
    enabled,
  });
}

// Never optimistically display recorded UPI/bank transfer as CONFIRMED.
export function useRecordPayment() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: CreatePaymentDto) => paymentsService.record(payload),
    onSuccess: () => {
      pushToast({
        tone: 'info',
        title: 'Payment Reference Recorded',
        description: 'Status remains Pending Confirmation until verified.',
      });
      qc.invalidateQueries({ queryKey: queryKeys.payments.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useSimulateWebhook() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: SandboxWebhookPayload) => paymentsService.simulateWebhook(payload),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Sandbox Webhook Confirmed' });
      qc.invalidateQueries({ queryKey: queryKeys.payments.all });
      qc.invalidateQueries({ queryKey: queryKeys.reconciliation.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}
