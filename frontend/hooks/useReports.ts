'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { reportsService, type ReportExportType } from '@/services';
import { queryKeys } from './query-keys';
import { useAuth } from './useAuth';
import { useToast } from './useToast';

export function useAdminSummary(districtId?: string, mandalId?: string, enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.reports.summary(districtId, mandalId, user?.username),
    queryFn: () => reportsService.getSummary({ districtId, mandalId }),
    staleTime: 20_000,
    enabled,
  });
}

export function useMemberDashboard(enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.reports.memberDashboard(user?.username),
    queryFn: ({ signal }) => reportsService.getMemberDashboard(undefined, signal),
    staleTime: 15_000,
    enabled,
  });
}

export function useExportReportCsv() {
  const { pushToast } = useToast();
  return useMutation({
    mutationFn: async (type: ReportExportType) => {
      const csvText = await reportsService.exportCsv(type);
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const filename = `indiramitra-${type}-demo.csv`;
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(url);
      return filename;
    },
    onSuccess: (filename) => {
      pushToast({ tone: 'success', title: 'CSV Export Downloaded', description: filename });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Export failed', description: e.message }),
  });
}
