'use client';

import { useQuery } from '@tanstack/react-query';
import { fieldOperationsService } from '@/services';
import { queryKeys } from './query-keys';

export function useFieldDashboard(enabled = true) {
  return useQuery({
    queryKey: queryKeys.fieldOperations.dashboard(),
    queryFn: () => fieldOperationsService.getDashboard(),
    staleTime: 15_000,
    enabled,
  });
}
