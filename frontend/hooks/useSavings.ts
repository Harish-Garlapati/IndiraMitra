'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  savingsService,
  type FinancialAdjustmentDto,
  type SavingsCollectionDto,
} from '@/services';
import { queryKeys } from './query-keys';
import { useToast } from './useToast';

export function useShgSavingsLedger(shgId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.savings.ledger(shgId),
    queryFn: () => savingsService.getShgLedger(shgId),
    staleTime: 15_000,
    enabled: Boolean(shgId) && enabled,
  });
}

export function useMemberPassbook(memberId?: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.savings.passbook(memberId),
    queryFn: ({ signal }) => savingsService.getMemberPassbook(memberId as number, signal),
    staleTime: 15_000,
    enabled: Boolean(memberId) && enabled,
  });
}

// Strict financial integrity: never performs optimistic balance updates prior to server confirmation.
export function useRecordSavingsCollection() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: SavingsCollectionDto) => savingsService.recordCollection(payload),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Collection Posted',
        description: 'Recorded with receipt & balanced double-entry journal.',
      });
      qc.invalidateQueries({ queryKey: queryKeys.savings.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useSavingsAdjustment() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: FinancialAdjustmentDto) => savingsService.createAdjustment(payload),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Reversal Entry Posted',
        description: 'Original history preserved; offsetting adjustment added.',
      });
      qc.invalidateQueries({ queryKey: queryKeys.savings.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}
