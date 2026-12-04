import { apiFetch, buildQuery } from '@/lib/api';
import type { CreateShgDto, PaginatedResult, ShgDetail, ShgListItem } from './types';

export interface ShgListParams {
  search?: string;
  districtId?: number;
  mandalId?: number;
  villageId?: number;
  classification?: string;
  verificationStatus?: string;
  page?: number;
  limit?: number;
}

export const shgsService = {
  list: (params: ShgListParams = {}) =>
    apiFetch<PaginatedResult<ShgListItem>>(`/shgs${buildQuery({ ...params })}`),

  getById: (id: number | string) => apiFetch<ShgDetail>(`/shgs/${id}`),

  create: (payload: CreateShgDto) =>
    apiFetch<ShgListItem>('/shgs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verify: (id: number, decision: 'VERIFIED' | 'REJECTED', notes?: string) =>
    apiFetch<ShgListItem>(`/shgs/${id}/verify`, {
      method: 'POST',
      body: JSON.stringify({ decision, notes }),
    }),
};
