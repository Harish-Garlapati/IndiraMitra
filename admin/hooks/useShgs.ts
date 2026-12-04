'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { shgsService, type CreateShgDto, type ShgListParams } from '@/services';
import { queryKeys } from './query-keys';
import { useToast } from './useToast';

export function useShgs(params: ShgListParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.shgs.list(params),
    queryFn: () => shgsService.list(params),
    staleTime: 20_000,
    enabled,
  });
}

export function useShgDetail(id: number | string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.shgs.detail(id),
    queryFn: () => shgsService.getById(id as number | string),
    staleTime: 20_000,
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateShg() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: CreateShgDto) => shgsService.create(payload),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'SHG Registered',
        description: 'Queued for Maker-Checker verification.',
      });
      qc.invalidateQueries({ queryKey: queryKeys.shgs.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useVerifyShg() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({
      id,
      decision,
      notes,
    }: {
      id: number;
      decision: 'VERIFIED' | 'REJECTED';
      notes?: string;
    }) => shgsService.verify(id, decision, notes),
    onSuccess: (_d, vars) => {
      pushToast({
        tone: 'success',
        title: `SHG ${vars.decision}`,
        description: 'Verification record and audit trail saved.',
      });
      qc.invalidateQueries({ queryKey: queryKeys.shgs.all });
      qc.invalidateQueries({ queryKey: queryKeys.approvals.all });
    },
    onError: (e: Error) =>
      pushToast({ tone: 'error', title: 'Verification Blocked', description: e.message }),
  });
}
