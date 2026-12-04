import { apiFetch, buildQuery } from '@/lib/api';
import type { AuditLogItem } from './types';

export const auditService = {
  listLogs: (params: { entityType?: string; action?: string; limit?: number } = {}) =>
    apiFetch<AuditLogItem[]>(`/audit-logs${buildQuery(params)}`),
};
