import { apiFetch } from '@/lib/api';
import type {
  FieldDashboardResponse,
  OfflineSyncEventDto,
  SyncBatchResponse,
  SyncConflictItem,
} from './types';

export interface LogFieldVisitInput {
  shgId: number;
  visitDate: string;
  purpose: string;
  checklist?: Record<string, boolean>;
  notes?: string;
  status?: 'PLANNED' | 'COMPLETED';
}

export const fieldOperationsService = {
  getDashboard: () => apiFetch<FieldDashboardResponse>('/field-operations/dashboard'),

  logVisit: (payload: LogFieldVisitInput) =>
    apiFetch<{ id: number; status: string }>('/field-operations/visits', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  syncOfflineEvents: (events: OfflineSyncEventDto[]) =>
    apiFetch<SyncBatchResponse>('/field-operations/sync', {
      method: 'POST',
      body: JSON.stringify({ events }),
    }),

  listConflicts: () => apiFetch<SyncConflictItem[]>('/field-operations/conflicts'),

  resolveConflict: (
    id: number,
    resolutionStatus: 'ACCEPTED_CLIENT' | 'KEPT_SERVER' | 'DISMISSED',
  ) =>
    apiFetch<SyncConflictItem>(`/field-operations/conflicts/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ resolutionStatus }),
    }),
};
