import { apiFetch, buildQuery } from '@/lib/api';
import type {
  GeographyDistrict,
  GeographyMandal,
  GeographyState,
  GeographyUlb,
  GeographyVillage,
} from './types';

export interface CreateDistrictInput {
  stateId: number;
  code: string;
  name: string;
  nameTe?: string;
}

export const geographyService = {
  getTree: () => apiFetch<{ states: GeographyState[] }>('/geography/tree'),

  getDistricts: (stateId?: number) =>
    apiFetch<GeographyDistrict[]>(`/geography/districts${buildQuery({ stateId })}`),

  getMandals: (districtId?: number | string) =>
    apiFetch<GeographyMandal[]>(`/geography/mandals${buildQuery({ districtId })}`),

  getVillages: (mandalId?: number | string) =>
    apiFetch<GeographyVillage[]>(`/geography/villages${buildQuery({ mandalId })}`),

  getUlbs: (districtId?: number | string) =>
    apiFetch<GeographyUlb[]>(`/geography/ulbs${buildQuery({ districtId })}`),

  createDistrict: (payload: CreateDistrictInput) =>
    apiFetch<GeographyDistrict>('/geography/districts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
