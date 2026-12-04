import { apiFetch } from '@/lib/api';
import type { BusinessProfileItem } from './types';

export const businessesService = {
  list: () => apiFetch<BusinessProfileItem[]>('/businesses'),

  listCategories: () =>
    apiFetch<{ id: number; code: string; name: string; nameTe?: string | null }[]>(
      '/businesses/categories',
    ),

  getPnl: (id: number) =>
    apiFetch<{ revenue: string; expenses: string; netProfit: string }>(`/businesses/${id}/pnl`),
};
