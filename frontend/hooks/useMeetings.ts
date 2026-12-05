'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { meetingsService, type CreateMeetingDto } from '@/services';
import { queryKeys } from './query-keys';
import { useToast } from './useToast';

export function useMeetings(shgId?: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.meetings.list(shgId),
    queryFn: () => meetingsService.list(shgId),
    staleTime: 20_000,
    enabled,
  });
}

export function useMeetingDetail(id: number | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.meetings.detail(id ?? 0),
    queryFn: () => meetingsService.getById(id as number),
    staleTime: 20_000,
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateMeeting() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: CreateMeetingDto) => meetingsService.create(payload),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Meeting Scheduled' });
      qc.invalidateQueries({ queryKey: queryKeys.meetings.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}
