'use client';

import { useQuery } from '@tanstack/react-query';
import { businessesService } from '@/services';
import { queryKeys } from './query-keys';

export function useBusinesses(enabled = true) {
  return useQuery({
    queryKey: queryKeys.businesses.list(),
    queryFn: () => businessesService.list(),
    staleTime: 30_000,
    enabled,
  });
}
