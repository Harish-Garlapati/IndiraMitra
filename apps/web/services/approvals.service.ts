import { apiFetch, buildQuery } from '@/lib/api';
import type { ApprovalRequestItem } from './types';

export const approvalsService = {
  list: (status?: string) =>
    apiFetch<ApprovalRequestItem[]>(`/approvals${buildQuery({ status })}`),

  act: (id: number, action: 'APPROVE' | 'REJECT', reason?: string) =>
    apiFetch<ApprovalRequestItem>(`/approvals/${id}/act`, {
      method: 'POST',
      body: JSON.stringify({ action, reason }),
    }),
};
