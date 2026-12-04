import { apiFetch } from '@/lib/api';
import type { OrganizationItem } from './types';

export interface CreateOrganizationInput {
  stateId?: number;
  code: string;
  name: string;
  nameTe?: string;
  orgType?: 'FEDERATION' | 'VO' | 'MS' | 'SLF' | 'NGO_PARTNER';
  description?: string;
}

export const organizationsService = {
  list: () => apiFetch<OrganizationItem[]>('/organizations'),
  create: (payload: CreateOrganizationInput) =>
    apiFetch<OrganizationItem>('/organizations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
