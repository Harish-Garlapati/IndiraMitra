'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  schemesService,
  type ApplySchemeInput,
  type UpdateSchemeStatusInput,
} from '@/services';
import { queryKeys } from './query-keys';
import { useToast } from './useToast';

export function useSchemes(enabled = true) {
  return useQuery({
    queryKey: queryKeys.schemes.catalog(),
    queryFn: () => schemesService.list(),
    staleTime: 60_000,
    enabled,
  });
}

export function useSchemeApplications(enabled = true) {
  return useQuery({
    queryKey: queryKeys.schemes.applications(),
    queryFn: () => schemesService.listApplications(),
    staleTime: 20_000,
    enabled,
  });
}

export function useSchemeBenefits(enabled = true) {
  return useQuery({
    queryKey: queryKeys.schemes.benefits(),
    queryFn: () => schemesService.listBenefits(),
    staleTime: 30_000,
    enabled,
  });
}

export function useApplyScheme() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: ApplySchemeInput) => schemesService.apply(payload),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Scheme Application Submitted',
        description: 'Awaiting authorized department verification.',
      });
      qc.invalidateQueries({ queryKey: queryKeys.schemes.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useUpdateSchemeStatus() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateSchemeStatusInput }) =>
      schemesService.updateApplicationStatus(id, payload),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Application Status Updated' });
      qc.invalidateQueries({ queryKey: queryKeys.schemes.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}
