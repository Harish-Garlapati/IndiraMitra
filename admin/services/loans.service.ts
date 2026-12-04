import { apiFetch, buildQuery } from '@/lib/api';
import type {
  LoanAccountItem,
  LoanApplicationItem,
  LoanApplicationRequestDto,
  LoanRepaymentDto,
  LoanScheduleResponse,
} from './types';

export interface ApproveLoanInput {
  decision: 'APPROVED' | 'REJECTED';
  sanctionedAmount?: string;
  externalSanctionRef?: string;
  remarks?: string;
}

export interface DisburseLoanInput {
  mode: 'BANK_TRANSFER' | 'STREE_NIDHI_TRF' | 'INTERNAL_CASH';
  disbursementDate: string;
}

export const loansService = {
  listApplications: (status?: string) =>
    apiFetch<LoanApplicationItem[]>(`/loans/applications${buildQuery({ status })}`),

  apply: (payload: LoanApplicationRequestDto) =>
    apiFetch<LoanApplicationItem>('/loans', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  approveApplication: (id: number, payload: ApproveLoanInput) =>
    apiFetch<{ approval: unknown; loanAccount?: LoanAccountItem }>(
      `/loans/applications/${id}/approve`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  listLoans: (status?: string) =>
    apiFetch<LoanAccountItem[]>(`/loans${buildQuery({ status })}`),

  getById: (id: number | string) => apiFetch<LoanAccountItem>(`/loans/${id}`),

  getSchedule: (id: number) => apiFetch<LoanScheduleResponse>(`/loans/${id}/schedule`),

  disburse: (id: number, payload: DisburseLoanInput) =>
    apiFetch<{ schedule: unknown }>(`/loans/${id}/disburse`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  recordRepayment: (id: number, payload: LoanRepaymentDto) =>
    apiFetch<LoanAccountItem>(`/loans/${id}/repayments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
