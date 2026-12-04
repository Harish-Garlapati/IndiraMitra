import { apiFetch } from '@/lib/api';
import type { BenefitRecordItem, SchemeApplicationItem, SchemeItem } from './types';

export interface ApplySchemeInput {
  schemeId: number;
  shgId: number;
  memberId: number;
  consentGranted: boolean;
}

export interface UpdateSchemeStatusInput {
  status: 'UNDER_REVIEW' | 'APPROVED_DEMO' | 'REJECTED';
  remarks?: string;
}

export const schemesService = {
  list: () => apiFetch<SchemeItem[]>('/schemes'),

  listApplications: () => apiFetch<SchemeApplicationItem[]>('/schemes/applications'),

  apply: (payload: ApplySchemeInput) =>
    apiFetch<SchemeApplicationItem>('/schemes/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateApplicationStatus: (id: number, payload: UpdateSchemeStatusInput) =>
    apiFetch<SchemeApplicationItem>(`/schemes/applications/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listBenefits: () => apiFetch<BenefitRecordItem[]>('/schemes/benefits'),
};
