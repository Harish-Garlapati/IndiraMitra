import type { MemberListParams, ShgListParams } from '@/services';

export const queryKeys = {
  geography: {
    all: ['geography'] as const,
    tree: () => [...queryKeys.geography.all, 'tree'] as const,
    districts: (stateId?: number) => [...queryKeys.geography.all, 'districts', stateId ?? 'all'] as const,
    mandals: (districtId?: number | string) => [...queryKeys.geography.all, 'mandals', districtId ?? 'all'] as const,
  },
  organizations: {
    all: ['organizations'] as const,
  },
  shgs: {
    all: ['shgs'] as const,
    list: (params?: ShgListParams) => [...queryKeys.shgs.all, 'list', params ?? {}] as const,
    detail: (id: number | string | null | undefined) => [...queryKeys.shgs.all, 'detail', id ?? null] as const,
  },
  members: {
    all: ['members'] as const,
    list: (params?: MemberListParams) => [...queryKeys.members.all, 'list', params ?? {}] as const,
    detail: (id: number | string | null | undefined) => [...queryKeys.members.all, 'detail', id ?? null] as const,
  },
  savings: {
    all: ['savings'] as const,
    ledger: (shgId: number) => [...queryKeys.savings.all, 'ledger', shgId] as const,
    passbook: (memberId?: number) => [...queryKeys.savings.all, 'passbook', memberId ?? null] as const,
  },
  loans: {
    all: ['loans'] as const,
    list: (status?: string) => [...queryKeys.loans.all, 'list', status ?? 'all'] as const,
    applications: (status?: string) => [...queryKeys.loans.all, 'applications', status ?? 'all'] as const,
    schedule: (loanId: number) => [...queryKeys.loans.all, 'schedule', loanId] as const,
  },
  payments: {
    all: ['payments'] as const,
    list: (status?: string) => [...queryKeys.payments.all, 'list', status ?? 'all'] as const,
  },
  reconciliation: {
    all: ['reconciliation'] as const,
    runs: () => [...queryKeys.reconciliation.all, 'runs'] as const,
    exceptions: (status?: string) => [...queryKeys.reconciliation.all, 'exceptions', status ?? 'all'] as const,
  },
  meetings: {
    all: ['meetings'] as const,
    list: (shgId?: number) => [...queryKeys.meetings.all, 'list', shgId ?? 'all'] as const,
    detail: (id: number) => [...queryKeys.meetings.all, 'detail', id] as const,
  },
  schemes: {
    all: ['schemes'] as const,
    catalog: () => [...queryKeys.schemes.all, 'catalog'] as const,
    applications: () => [...queryKeys.schemes.all, 'applications'] as const,
    benefits: () => [...queryKeys.schemes.all, 'benefits'] as const,
  },
  businesses: {
    all: ['businesses'] as const,
    list: () => [...queryKeys.businesses.all, 'list'] as const,
  },
  training: {
    all: ['training'] as const,
    courses: () => [...queryKeys.training.all, 'courses'] as const,
    enrollments: (memberId?: number) => [...queryKeys.training.all, 'enrollments', memberId ?? 'all'] as const,
  },
  grievances: {
    all: ['grievances'] as const,
    list: (status?: string) => [...queryKeys.grievances.all, 'list', status ?? 'all'] as const,
  },
  approvals: {
    all: ['approvals'] as const,
    list: (status?: string) => [...queryKeys.approvals.all, 'list', status ?? 'all'] as const,
  },
  reports: {
    all: ['reports'] as const,
    summary: (districtId?: string, mandalId?: string, username?: string) =>
      [...queryKeys.reports.all, 'summary', districtId ?? '', mandalId ?? '', username ?? ''] as const,
    memberDashboard: (username?: string) => [...queryKeys.reports.all, 'member-dashboard', username ?? ''] as const,
  },
  integrations: {
    all: ['integrations'] as const,
  },
  notifications: {
    all: ['notifications'] as const,
  },
  fieldOperations: {
    all: ['field-operations'] as const,
    dashboard: () => [...queryKeys.fieldOperations.all, 'dashboard'] as const,
  },
  users: {
    all: ['users'] as const,
    list: () => [...queryKeys.users.all, 'list'] as const,
    roles: () => ['roles'] as const,
  },
  audit: {
    all: ['audit-logs'] as const,
    list: (limit = 100) => [...queryKeys.audit.all, limit] as const,
  },
  settings: {
    all: ['settings'] as const,
  },
};
