import { apiDownloadText, apiFetch, buildQuery } from '@/lib/api';
import type { MemberDashboardPayload, ReportsSummaryResponse } from './types';

export type ReportExportType = 'shg-performance' | 'savings-collection' | 'loan-portfolio';

export const reportsService = {
  getSummary: (params: { districtId?: string | number; mandalId?: string | number } = {}) =>
    apiFetch<ReportsSummaryResponse>(`/reports/summary${buildQuery(params)}`),

  getMemberDashboard: (memberId?: number, signal?: AbortSignal) =>
    apiFetch<MemberDashboardPayload>(
      `/reports/member-dashboard${buildQuery({ memberId })}`,
      signal ? { signal } : undefined,
    ),

  exportCsv: (type: ReportExportType = 'shg-performance') =>
    apiDownloadText(`/reports/export${buildQuery({ type })}`),
};
