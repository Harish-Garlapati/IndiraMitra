export const ROLE_CODES = [
  'SUPER_ADMIN',
  'STATE_ADMIN',
  'DISTRICT_ADMIN',
  'MANDAL_ADMIN',
  'VILLAGE_COORDINATOR',
  'SHG_SUPERVISOR',
  'FINANCE_ADMIN',
  'LOAN_ADMIN',
  'SCHEME_ADMIN',
  'BUSINESS_ADMIN',
  'HR_ADMIN',
  'AUDIT_ADMIN',
  'FIELD_OFFICER',
  'CRP',
  'SHG_PRESIDENT',
  'SHG_SECRETARY',
  'SHG_TREASURER',
  'SHG_MEMBER',
] as const;

export type RoleCode = (typeof ROLE_CODES)[number];

export const PERMISSION_CODES = [
  'dashboard:view',
  'geography:read',
  'geography:manage',
  'organization:read',
  'organization:manage',
  'shg:read',
  'shg:create',
  'shg:update',
  'shg:verify',
  'member:read',
  'member:create',
  'member:update',
  'member:verify',
  'savings:read',
  'savings:collect',
  'savings:verify',
  'savings:reverse',
  'loan:read',
  'loan:apply',
  'loan:approve',
  'loan:disburse',
  'loan:repay',
  'loan:close',
  'payment:read',
  'payment:record',
  'payment:reconcile',
  'meeting:read',
  'meeting:manage',
  'scheme:read',
  'scheme:apply',
  'scheme:administer',
  'business:read',
  'business:manage',
  'training:read',
  'training:manage',
  'grievance:read',
  'grievance:create',
  'grievance:resolve',
  'field:read',
  'field:manage',
  'field:sync',
  'approval:read',
  'approval:act',
  'report:read',
  'report:export',
  'audit:read',
  'integration:read',
  'integration:manage',
  'user:read',
  'user:manage',
  'settings:manage',
] as const;

export type PermissionCode = (typeof PERMISSION_CODES)[number];

export type GeographyScopeLevel =
  | 'STATE'
  | 'DISTRICT'
  | 'MANDAL'
  | 'VILLAGE'
  | 'PANCHAYAT'
  | 'ULB'
  | 'SHG';

export type RuralUrbanClassification = 'RURAL' | 'URBAN';
export type LanguageCode = 'en' | 'te';

export interface GeographicScopeRef {
  scopeLevel: GeographyScopeLevel;
  stateId?: number | null;
  districtId?: number | null;
  mandalId?: number | null;
  villageId?: number | null;
  panchayatId?: number | null;
  ulbId?: number | null;
  shgId?: number | null;
}

export interface AuthUserProfile {
  publicId: string;
  username: string;
  fullName: string;
  fullNameTe?: string | null;
  email?: string | null;
  phoneMasked: string;
  preferredLanguage: LanguageCode;
  roles: RoleCode[];
  permissions: PermissionCode[];
  scopes: GeographicScopeRef[];
  memberPublicId?: string | null;
  shgPublicId?: string | null;
  fieldOfficerPublicId?: string | null;
  isDemoAccount: boolean;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
  requestId?: string;
  timestamp: string;
  isDemoData?: boolean;
}

/**
 * Exact integer-paise currency helpers (never uses IEEE-754 float arithmetic).
 */
export function decimalStringToPaise(value: string | number): bigint {
  const normalized = String(value).trim();
  if (!/^-?\d+(\.\d{1,4})?$/.test(normalized)) {
    throw new Error(`Invalid monetary decimal string: "${value}"`);
  }
  const negative = normalized.startsWith('-');
  const unsigned = negative ? normalized.slice(1) : normalized;
  const [wholePart, fracPart = ''] = unsigned.split('.');
  const paddedFrac = (fracPart + '00').slice(0, 2);
  const paise = BigInt(wholePart) * 100n + BigInt(paddedFrac);
  return negative ? -paise : paise;
}

export function paiseToDecimalString(paise: bigint): string {
  const negative = paise < 0n;
  const abs = negative ? -paise : paise;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  return `${negative ? '-' : ''}${whole.toString()}.${frac}`;
}

export function addDecimalStrings(a: string, b: string): string {
  return paiseToDecimalString(decimalStringToPaise(a) + decimalStringToPaise(b));
}

export function subtractDecimalStrings(a: string, b: string): string {
  return paiseToDecimalString(decimalStringToPaise(a) - decimalStringToPaise(b));
}

export function formatINR(value: string | number): string {
  const paise = decimalStringToPaise(value);
  const negative = paise < 0n;
  const abs = negative ? -paise : paise;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  const formattedWhole = Number(whole <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(whole) : whole).toLocaleString(
    'en-IN',
  );
  return `${negative ? '-' : ''}₹${formattedWhole}.${frac}`;
}

export function maskBankAccount(accountNumber: string): string {
  const clean = accountNumber.replace(/\s+/g, '');
  if (clean.length <= 4) return 'XXXX';
  return `${'X'.repeat(clean.length - 4)}${clean.slice(-4)}`;
}
