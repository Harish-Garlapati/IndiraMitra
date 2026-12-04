import { apiFetch, buildQuery } from '@/lib/api';
import type { CreatePaymentDto, PaymentRecordItem } from './types';

export interface SandboxWebhookPayload {
  providerName?: string;
  providerEventId: string;
  eventType?: 'PAYMENT_CAPTURED' | 'PAYMENT_FAILED';
  paymentRef: string;
  amount: string;
  providerReference?: string;
}

export const paymentsService = {
  list: (status?: string) =>
    apiFetch<PaymentRecordItem[]>(`/payments${buildQuery({ status })}`),

  record: (payload: CreatePaymentDto) =>
    apiFetch<{ payment: PaymentRecordItem; receipt: unknown }>('/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  simulateWebhook: (payload: SandboxWebhookPayload) =>
    apiFetch<{ matched: boolean; payment?: PaymentRecordItem }>(
      '/payments/sandbox/simulate-webhook',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),
};
