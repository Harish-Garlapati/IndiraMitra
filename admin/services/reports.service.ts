import { apiDownloadText, apiFetch, buildQuery } from '@/lib/api';
import type { MemberDashboardPayload, ReportsSummaryResponse } from './types';

export type ReportExportType = 'shg-performance' | 'savings-collection' | 'loan-portfolio';

export const reportsService = {
  getSummary: (params: { districtId?: string | number; mandalId?: string | number } = {}) =>
    apiFetch<ReportsSummaryResponse>(`/reports/summary${buildQuery(params)}`),

  getMemberDashboard: (memberId?: number) =>
    apiFetch<MemberDashboardPayload>(`/reports/member-dashboard${buildQuery({ memberId })}`),

  exportCsv: (type: ReportExportType = 'shg-performance') =>
    apiDownloadText(`/reports/export${buildQuery({ type })}`),
};
