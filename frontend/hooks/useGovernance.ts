'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approvalsService,
  auditService,
  geographyService,
  grievancesService,
  integrationsService,
  organizationsService,
  settingsService,
  trainingService,
  usersService,
  type CreateDistrictInput,
  type CreateGrievanceDto,
  type CreateUserInput,
  type UpdateGrievanceStatusInput,
} from '@/services';
import { queryKeys } from './query-keys';
import { useToast } from './useToast';

export function useGeographyTree() {
  return useQuery({
    queryKey: queryKeys.geography.tree(),
    queryFn: () => geographyService.getTree(),
    staleTime: 60_000,
  });
}

export function useDistricts(stateId?: number) {
  return useQuery({
    queryKey: queryKeys.geography.districts(stateId),
    queryFn: () => geographyService.getDistricts(stateId),
    staleTime: 60_000,
  });
}

export function useMandals(districtId?: number | string) {
  return useQuery({
    queryKey: queryKeys.geography.mandals(districtId),
    queryFn: () => geographyService.getMandals(districtId),
    staleTime: 60_000,
    enabled: Boolean(districtId),
  });
}

export function useCreateDistrict() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: CreateDistrictInput) => geographyService.createDistrict(payload),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'District created' });
      qc.invalidateQueries({ queryKey: queryKeys.geography.all });
    },
    onError: (e: Error) =>
      pushToast({ tone: 'error', title: 'Creation failed', description: e.message }),
  });
}

export function useOrganizations() {
  return useQuery({
    queryKey: queryKeys.organizations.all,
    queryFn: () => organizationsService.list(),
    staleTime: 60_000,
  });
}

export function useTrainingCourses(enabled = true) {
  return useQuery({
    queryKey: queryKeys.training.courses(),
    queryFn: () => trainingService.listCourses(),
    staleTime: 60_000,
    enabled,
  });
}

export function useTrainingEnrollments(memberId?: number) {
  return useQuery({
    queryKey: queryKeys.training.enrollments(memberId),
    queryFn: () => trainingService.listEnrollments(memberId),
    staleTime: 20_000,
  });
}

export function useEnrollTraining() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: { courseId: number; memberId?: number }) =>
      trainingService.enroll(payload),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Enrolled in Training Course' });
      qc.invalidateQueries({ queryKey: queryKeys.training.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useGrievances(status?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.grievances.list(status),
    queryFn: ({ signal }) => grievancesService.list(status, signal),
    staleTime: 20_000,
    enabled,
  });
}

export function useCreateGrievance() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: CreateGrievanceDto) => grievancesService.create(payload),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Grievance Ticket Created' });
      qc.invalidateQueries({ queryKey: queryKeys.grievances.all });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useUpdateGrievanceStatus() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateGrievanceStatusInput }) =>
      grievancesService.updateStatus(id, payload),
    onSuccess: (_d, vars) => {
      pushToast({ tone: 'success', title: `Ticket marked ${vars.payload.status}` });
      qc.invalidateQueries({ queryKey: queryKeys.grievances.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useApprovals(status?: string) {
  return useQuery({
    queryKey: queryKeys.approvals.list(status),
    queryFn: () => approvalsService.list(status),
    staleTime: 15_000,
  });
}

export function useActApproval() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({
      id,
      action,
      reason,
    }: {
      id: number;
      action: 'APPROVE' | 'REJECT';
      reason?: string;
    }) => approvalsService.act(id, action, reason),
    onSuccess: (_d, vars) => {
      pushToast({ tone: 'success', title: `Request ${vars.action}D` });
      qc.invalidateQueries({ queryKey: queryKeys.approvals.all });
      qc.invalidateQueries({ queryKey: queryKeys.shgs.all });
      qc.invalidateQueries({ queryKey: queryKeys.loans.all });
    },
    onError: (e: Error) =>
      pushToast({ tone: 'error', title: 'Segregation Enforcement', description: e.message }),
  });
}

export function useIntegrations() {
  return useQuery({
    queryKey: queryKeys.integrations.all,
    queryFn: () => integrationsService.list(),
    staleTime: 30_000,
  });
}

export function useSandboxSync() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (code: string) => integrationsService.runSandboxSync(code),
    onSuccess: (_res, code) => {
      pushToast({
        tone: 'info',
        title: `Sandbox Dry-Run Completed (${code})`,
        description: 'No external live government or banking endpoints were called.',
      });
      qc.invalidateQueries({ queryKey: queryKeys.integrations.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Sync Error', description: e.message }),
  });
}

export function useUsers() {
  return useQuery({
    queryKey: queryKeys.users.list(),
    queryFn: () => usersService.listUsers(),
    staleTime: 30_000,
  });
}

export function useRoles() {
  return useQuery({
    queryKey: queryKeys.users.roles(),
    queryFn: () => usersService.listRoles(),
    staleTime: 60_000,
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (payload: CreateUserInput) => usersService.createUser(payload),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'User Account Created' });
      qc.invalidateQueries({ queryKey: queryKeys.users.all });
    },
    onError: (e: Error) => pushToast({ tone: 'error', title: 'Error', description: e.message }),
  });
}

export function useAuditLogs(limit = 100) {
  return useQuery({
    queryKey: queryKeys.audit.list(limit),
    queryFn: () => auditService.listLogs({ limit }),
    staleTime: 15_000,
  });
}

export function useSettings() {
  return useQuery({
    queryKey: queryKeys.settings.all,
    queryFn: () => settingsService.getAll(),
    staleTime: 60_000,
  });
}
