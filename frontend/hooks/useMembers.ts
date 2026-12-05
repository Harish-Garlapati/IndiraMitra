'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { membersService, type CreateMemberDto, type MemberListParams } from '@/services';
import { queryKeys } from './query-keys';
import { useToast } from './useToast';

export function useMembers(params: MemberListParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.members.list(params),
    queryFn: () => membersService.list(params),
    staleTime: 20_000,
    enabled,
  });
}

export function useMemberDetail(id: number | string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.members.detail(id),
    queryFn: ({ signal }) => membersService.getById(id as number | string, signal),
    staleTime: 30_000,
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateMember() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: CreateMemberDto) => membersService.create(payload),
    onSuccess: () => {
      pushToast({
        tone: 'success',
        title: 'Member Added',
        description: 'Recorded with DPDP consent & personal savings account.',
      });
      qc.invalidateQueries({ queryKey: queryKeys.members.all });
      qc.invalidateQueries({ queryKey: queryKeys.shgs.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useVerifyMember() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({
      id,
      decision = 'VERIFIED',
      notes = 'Admin verified',
    }: {
      id: number;
      decision?: 'VERIFIED' | 'REJECTED';
      notes?: string;
    }) => membersService.verify(id, decision, notes),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Member Verified' });
      qc.invalidateQueries({ queryKey: queryKeys.members.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}
