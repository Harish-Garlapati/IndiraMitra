import { apiFetch, buildQuery } from '@/lib/api';
import type { CreateMemberDto, MemberDetail, MemberListItem, PaginatedResult } from './types';

export interface MemberListParams {
  search?: string;
  shgId?: number;
  verificationStatus?: string;
  page?: number;
  limit?: number;
}

export const membersService = {
  list: (params: MemberListParams = {}) =>
    apiFetch<PaginatedResult<MemberListItem>>(`/members${buildQuery({ ...params })}`),

  getById: (id: number | string, signal?: AbortSignal) =>
    apiFetch<MemberDetail>(`/members/${id}`, signal ? { signal } : undefined),

  create: (payload: CreateMemberDto) =>
    apiFetch<MemberListItem>('/members', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verify: (id: number, decision: 'VERIFIED' | 'REJECTED', notes?: string) =>
    apiFetch<MemberListItem>(`/members/${id}/verify`, {
      method: 'POST',
      body: JSON.stringify({ decision, notes }),
    }),
};
