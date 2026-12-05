import { apiFetch, buildQuery } from '@/lib/api';
import type { CreateGrievanceDto, GrievanceItem } from './types';

export interface UpdateGrievanceStatusInput {
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'ESCALATED' | 'RESOLVED' | 'CLOSED';
  remarks: string;
}

export const grievancesService = {
  list: (status?: string, signal?: AbortSignal) =>
    apiFetch<GrievanceItem[]>(`/grievances${buildQuery({ status })}`, signal ? { signal } : undefined),

  getById: (id: number) => apiFetch<GrievanceItem>(`/grievances/${id}`),

  create: (payload: CreateGrievanceDto) =>
    apiFetch<GrievanceItem>('/grievances', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  assign: (id: number, assignedToUserId: number) =>
    apiFetch<GrievanceItem>(`/grievances/${id}/assign`, {
      method: 'POST',
      body: JSON.stringify({ assignedToUserId }),
    }),

  updateStatus: (id: number, payload: UpdateGrievanceStatusInput) =>
    apiFetch<GrievanceItem>(`/grievances/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
