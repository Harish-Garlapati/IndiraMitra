import { PermissionCode, RoleCode } from '@sakhisetu/shared-types';

export const APP_DISCLAIMER = {
  en: 'Independent Implementation Prototype — Clearly labelled synthetic demo data. Not an official Government of Telangana, LokOS, SERP, or MEPMA portal.',
  te: 'స్వతంత్ర నమూనా వేదిక — స్పష్టంగా గుర్తించబడిన డెమో డేటా మాత్రమే. ఇది తెలంగాణ ప్రభుత్వం, LokOS, SERP లేదా MEPMA అధికారిక పోర్టల్ కాదు.',
};

export const ROLE_LABELS: Record<RoleCode, { en: string; te: string }> = {
  SUPER_ADMIN: { en: 'Super Administrator', te: 'సూపర్ అడ్మినిస్ట్రేటర్' },
  STATE_ADMIN: { en: 'State Administrator', te: 'రాష్ట్ర అడ్మినిస్ట్రేటర్' },
  DISTRICT_ADMIN: { en: 'District Administrator', te: 'జిల్లా అడ్మినిస్ట్రేటర్' },
  MANDAL_ADMIN: { en: 'Mandal Administrator', te: 'మండల అడ్మినిస్ట్రేటర్' },
  VILLAGE_COORDINATOR: { en: 'Village Coordinator', te: 'గ్రామ సమన్వయకర్త' },
  SHG_SUPERVISOR: { en: 'SHG Supervisor', te: 'ఎస్‌హెచ్‌జీ సూపర్‌వైజర్' },
  FINANCE_ADMIN: { en: 'Finance Administrator', te: 'ఆర్థిక అడ్మినిస్ట్రేటర్' },
  LOAN_ADMIN: { en: 'Loan Administrator', te: 'రుణ అడ్మినిస్ట్రేటర్' },
  SCHEME_ADMIN: { en: 'Scheme Administrator', te: 'పథకాల అడ్మినిస్ట్రేటర్' },
  BUSINESS_ADMIN: { en: 'Business Administrator', te: 'వ్యాపార అడ్మినిస్ట్రేటర్' },
  HR_ADMIN: { en: 'HR Administrator', te: 'హెచ్‌ఆర్ అడ్మినిస్ట్రేటర్' },
  AUDIT_ADMIN: { en: 'Audit Administrator', te: 'ఆడిట్ అడ్మినిస్ట్రేటర్' },
  FIELD_OFFICER: { en: 'Field Officer', te: 'ఫీల్డ్ ఆఫీసర్' },
  CRP: { en: 'Community Resource Person', te: 'కమ్యూనిటీ రిసోర్స్ పర్సన్' },
  SHG_PRESIDENT: { en: 'SHG President', te: 'సంఘం అధ్యక్షురాలు' },
  SHG_SECRETARY: { en: 'SHG Secretary', te: 'సంఘం కార్యదర్శి' },
  SHG_TREASURER: { en: 'SHG Treasurer', te: 'సంఘం కోశాధికారి' },
  SHG_MEMBER: { en: 'SHG Member', te: 'సంఘం సభ్యురాలు' },
};

export const ROLE_PERMISSION_MATRIX: Record<RoleCode, PermissionCode[]> = {
  SUPER_ADMIN: [
    'dashboard:view', 'geography:read', 'geography:manage', 'organization:read', 'organization:manage',
    'shg:read', 'shg:create', 'shg:update', 'shg:verify', 'member:read', 'member:create', 'member:update', 'member:verify',
    'savings:read', 'savings:collect', 'savings:verify', 'savings:reverse',
    'loan:read', 'loan:apply', 'loan:approve', 'loan:disburse', 'loan:repay', 'loan:close',
    'payment:read', 'payment:record', 'payment:reconcile', 'meeting:read', 'meeting:manage',
    'scheme:read', 'scheme:apply', 'scheme:administer', 'business:read', 'business:manage',
    'training:read', 'training:manage', 'grievance:read', 'grievance:create', 'grievance:resolve',
    'field:read', 'field:manage', 'field:sync', 'approval:read', 'approval:act',
    'report:read', 'report:export', 'audit:read', 'integration:read', 'integration:manage',
    'user:read', 'user:manage', 'settings:manage',
  ],
  STATE_ADMIN: [
    'dashboard:view', 'geography:read', 'organization:read', 'shg:read', 'shg:verify',
    'member:read', 'member:verify', 'savings:read', 'loan:read', 'payment:read', 'meeting:read',
    'scheme:read', 'scheme:administer', 'business:read', 'training:read', 'grievance:read', 'grievance:resolve',
    'field:read', 'approval:read', 'approval:act', 'report:read', 'report:export', 'integration:read', 'user:read',
  ],
  DISTRICT_ADMIN: [
    'dashboard:view', 'geography:read', 'organization:read', 'shg:read', 'shg:create', 'shg:update', 'shg:verify',
    'member:read', 'member:create', 'member:update', 'member:verify', 'savings:read', 'loan:read', 'loan:approve',
    'payment:read', 'meeting:read', 'scheme:read', 'scheme:administer', 'business:read', 'training:read',
    'grievance:read', 'grievance:resolve', 'field:read', 'field:manage', 'approval:read', 'approval:act',
    'report:read', 'report:export',
  ],
  MANDAL_ADMIN: [
    'dashboard:view', 'geography:read', 'shg:read', 'shg:create', 'shg:update', 'shg:verify',
    'member:read', 'member:create', 'member:update', 'member:verify', 'savings:read', 'loan:read',
    'payment:read', 'meeting:read', 'meeting:manage', 'scheme:read', 'grievance:read', 'grievance:resolve',
    'field:read', 'approval:read', 'approval:act', 'report:read',
  ],
  VILLAGE_COORDINATOR: [
    'dashboard:view', 'geography:read', 'shg:read', 'shg:create', 'member:read', 'member:create', 'member:verify',
    'savings:read', 'savings:collect', 'loan:read', 'meeting:read', 'meeting:manage', 'grievance:read',
    'field:read', 'field:sync', 'report:read',
  ],
  SHG_SUPERVISOR: [
    'dashboard:view', 'geography:read', 'shg:read', 'member:read', 'savings:read', 'loan:read',
    'meeting:read', 'meeting:manage', 'field:read', 'grievance:read', 'report:read',
  ],
  FINANCE_ADMIN: [
    'dashboard:view', 'geography:read', 'shg:read', 'member:read',
    'savings:read', 'savings:collect', 'savings:verify', 'savings:reverse',
    'loan:read', 'payment:read', 'payment:record', 'payment:reconcile',
    'approval:read', 'approval:act', 'report:read', 'report:export', 'audit:read',
  ],
  LOAN_ADMIN: [
    'dashboard:view', 'geography:read', 'shg:read', 'member:read',
    'loan:read', 'loan:approve', 'loan:disburse', 'loan:repay', 'loan:close',
    'payment:read', 'approval:read', 'approval:act', 'report:read', 'report:export',
  ],
  SCHEME_ADMIN: [
    'dashboard:view', 'geography:read', 'shg:read', 'member:read',
    'scheme:read', 'scheme:administer', 'approval:read', 'approval:act', 'report:read', 'report:export',
  ],
  BUSINESS_ADMIN: [
    'dashboard:view', 'geography:read', 'shg:read', 'business:read', 'business:manage', 'report:read', 'report:export',
  ],
  HR_ADMIN: [
    'dashboard:view', 'geography:read', 'field:read', 'field:manage', 'training:read', 'training:manage', 'user:read', 'report:read',
  ],
  AUDIT_ADMIN: [
    'dashboard:view', 'geography:read', 'shg:read', 'member:read', 'savings:read', 'loan:read',
    'payment:read', 'meeting:read', 'approval:read', 'report:read', 'report:export', 'audit:read',
  ],
  FIELD_OFFICER: [
    'dashboard:view', 'geography:read', 'shg:read', 'shg:create', 'member:read', 'member:create', 'member:verify',
    'savings:read', 'savings:collect', 'loan:read', 'loan:repay', 'payment:read', 'payment:record',
    'meeting:read', 'meeting:manage', 'grievance:read', 'grievance:create', 'field:read', 'field:sync',
  ],
  CRP: [
    'dashboard:view', 'geography:read', 'shg:read', 'member:read', 'savings:read', 'savings:collect',
    'meeting:read', 'meeting:manage', 'training:read', 'grievance:read', 'grievance:create', 'field:read', 'field:sync',
  ],
  SHG_PRESIDENT: [
    'dashboard:view', 'shg:read', 'member:read', 'savings:read', 'savings:collect',
    'loan:read', 'loan:apply', 'payment:read', 'payment:record', 'meeting:read', 'meeting:manage',
    'scheme:read', 'scheme:apply', 'business:read', 'business:manage', 'training:read', 'grievance:read', 'grievance:create',
  ],
  SHG_SECRETARY: [
    'dashboard:view', 'shg:read', 'member:read', 'savings:read', 'loan:read', 'loan:apply',
    'payment:read', 'meeting:read', 'meeting:manage', 'scheme:read', 'scheme:apply',
    'business:read', 'training:read', 'grievance:read', 'grievance:create',
  ],
  SHG_TREASURER: [
    'dashboard:view', 'shg:read', 'member:read', 'savings:read', 'savings:collect',
    'loan:read', 'loan:repay', 'payment:read', 'payment:record', 'meeting:read',
    'scheme:read', 'business:read', 'business:manage', 'training:read', 'grievance:read', 'grievance:create',
  ],
  SHG_MEMBER: [
    'dashboard:view', 'shg:read', 'member:read', 'savings:read', 'loan:read', 'loan:apply',
    'payment:read', 'meeting:read', 'scheme:read', 'scheme:apply', 'business:read',
    'training:read', 'grievance:read', 'grievance:create',
  ],
};
