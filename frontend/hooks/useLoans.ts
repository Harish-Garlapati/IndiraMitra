'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  loansService,
  type ApproveLoanInput,
  type DisburseLoanInput,
  type LoanApplicationRequestDto,
  type LoanRepaymentDto,
} from '@/services';
import { queryKeys } from './query-keys';
import { useToast } from './useToast';

export function useLoans(status?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.loans.list(status),
    queryFn: () => loansService.listLoans(status),
    staleTime: 20_000,
    enabled,
  });
}

export function useLoanApplications(status?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.loans.applications(status),
    queryFn: () => loansService.listApplications(status),
    staleTime: 20_000,
    enabled,
  });
}

export function useLoanSchedule(loanId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.loans.schedule(loanId),
    queryFn: () => loansService.getSchedule(loanId),
    staleTime: 30_000,
    enabled: Boolean(loanId) && enabled,
  });
}

export function useApplyLoan() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: LoanApplicationRequestDto) => loansService.apply(payload),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Loan Request Submitted',
        description: 'Group resolution reference recorded for authorized review.',
      });
      qc.invalidateQueries({ queryKey: queryKeys.loans.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useApproveLoan() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ApproveLoanInput }) =>
      loansService.approveApplication(id, payload),
    onSuccess: (_d, vars) => {
      pushToast({ tone: 'success', title: `Application ${vars.payload.decision}` });
      qc.invalidateQueries({ queryKey: queryKeys.loans.all });
    },
    onError: (e: Error) =>
      pushToast({ tone: 'error', title: 'Action Blocked', description: e.message }),
  });
}

export function useDisburseLoan() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: DisburseLoanInput }) =>
      loansService.disburse(id, payload),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Loan Disbursed',
        description: 'EMI schedule generated with separated principal and interest.',
      });
      qc.invalidateQueries({ queryKey: queryKeys.loans.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useLoanRepayment() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: LoanRepaymentDto }) =>
      loansService.recordRepayment(id, payload),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Repayment Posted',
        description: 'Allocated in Fees -> Interest -> Principal order with receipt.',
      });
      qc.invalidateQueries({ queryKey: queryKeys.loans.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}
