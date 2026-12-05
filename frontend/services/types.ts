import type {
  AuthUserProfile,
  LanguageCode,
  PaginationMeta,
  RoleCode,
  RuralUrbanClassification,
} from '@contracts/shared-types';
import type { z } from 'zod';
import type {
  createGrievanceSchema,
  createMeetingSchema,
  createMemberSchema,
  createPaymentSchema,
  createShgSchema,
  financialAdjustmentSchema,
  loanApplicationSchema,
  loanRepaymentSchema,
  loginSchema,
  offlineSyncEventSchema,
  savingsCollectionSchema,
} from '@contracts/validation';

// Request DTOs reused from @contracts/validation
export type LoginRequestDto = z.infer<typeof loginSchema>;
export type CreateShgDto = z.infer<typeof createShgSchema>;
export type CreateMemberDto = z.infer<typeof createMemberSchema>;
export type SavingsCollectionDto = z.infer<typeof savingsCollectionSchema>;
export type FinancialAdjustmentDto = z.infer<typeof financialAdjustmentSchema>;
export type LoanApplicationRequestDto = z.infer<typeof loanApplicationSchema>;
export type LoanRepaymentDto = z.infer<typeof loanRepaymentSchema>;
export type CreatePaymentDto = z.infer<typeof createPaymentSchema>;
export type CreateMeetingDto = z.infer<typeof createMeetingSchema>;
export type CreateGrievanceDto = z.infer<typeof createGrievanceSchema>;
export type OfflineSyncEventDto = z.infer<typeof offlineSyncEventSchema>;

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUserProfile;
}

export interface GeographyState {
  id: number;
  code: string;
  name: string;
  nameTe?: string | null;
  districts?: GeographyDistrict[];
}

export interface GeographyDistrict {
  id: number;
  stateId: number;
  code: string;
  name: string;
  nameTe?: string | null;
  mandals?: GeographyMandal[];
  urbanLocalBodies?: GeographyUlb[];
  _count?: { mandals: number; shgs: number };
}

export interface GeographyMandal {
  id: number;
  districtId: number;
  code: string;
  name: string;
  nameTe?: string | null;
  classification: RuralUrbanClassification;
  villages?: GeographyVillage[];
  _count?: { villages: number; shgs: number };
}

export interface GeographyVillage {
  id: number;
  mandalId: number;
  code: string;
  name: string;
  nameTe?: string | null;
  pincode?: string | null;
  panchayat?: { id: number; name: string } | null;
  _count?: { shgs: number };
}

export interface GeographyUlb {
  id: number;
  districtId: number;
  code: string;
  name: string;
  ulbType: string;
  _count?: { shgs: number };
}

export interface OrganizationUnitItem {
  id: number;
  code: string;
  name: string;
  unitLevel: string;
}

export interface OrganizationItem {
  id: number;
  code: string;
  name: string;
  nameTe?: string | null;
  orgType: string;
  isOfficial: boolean;
  units?: OrganizationUnitItem[];
  _count?: { shgs: number };
}

export interface BankAccountSummary {
  id?: number;
  publicId?: string;
  bankName: string;
  ifscCode: string;
  accountMasked: string;
  linkageStatus?: string;
}

export interface ShgListItem {
  id: number;
  publicId?: string;
  groupCode: string;
  name: string;
  nameTe?: string | null;
  classification: RuralUrbanClassification;
  monthlySavingsTarget: string;
  verificationStatus: string;
  operationalStatus: string;
  grade?: string | null;
  district?: { id: number; name: string; code?: string } | null;
  mandal?: { id: number; name: string; code?: string } | null;
  village?: { id: number; name: string } | null;
  ulb?: { id: number; name: string } | null;
  savingsAccounts?: { id: number; currentBalance: string }[];
  _count?: { memberships: number; loanAccounts: number };
}

export interface ShgDetail extends ShgListItem {
  leadership?: {
    id: number;
    designation: string;
    member: { id: number; fullName: string; systemMemberCode: string };
  }[];
  memberships?: {
    id: number;
    roleInGroup: string;
    member: { id: number; systemMemberCode: string; fullName: string; verificationStatus: string };
  }[];
  bankAccounts?: BankAccountSummary[];
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface MemberListItem {
  id: number;
  publicId: string;
  systemMemberCode: string;
  fullName: string;
  fullNameTe?: string | null;
  phoneMasked: string;
  verificationStatus: string;
  membershipStatus: string;
  memberships?: { shg?: { id: number; name: string; groupCode?: string } | null }[];
  savingsAccounts?: { id: number; currentBalance: string }[];
}

export interface MemberDetail extends MemberListItem {
  bankAccounts?: BankAccountSummary[];
  consents?: { publicId: string; consentType: string; policyVersion: string }[];
}

export interface SavingsAccountSummary {
  id: number;
  accountNumber: string;
  shgId: number;
  memberId?: number | null;
  accountScope: string;
  currentBalance: string;
  member?: { id: number; fullName: string; systemMemberCode: string } | null;
}

export interface SavingsTransactionItem {
  id: number;
  transactionNumber: string;
  transactionType: string;
  amount: string;
  balanceAfter: string;
  paymentMethod: string;
  transactionReference: string;
  transactionDate: string;
  verificationStatus: string;
  isReversed?: boolean;
  member?: { id: number; fullName: string; systemMemberCode?: string } | null;
  receipt?: { receiptNumber: string; verificationCode: string } | null;
}

export interface ShgLedgerResponse {
  shg: { id: number; name: string; groupCode: string; monthlySavingsTarget: string };
  corpusAccount: SavingsAccountSummary | null;
  memberAccounts: SavingsAccountSummary[];
  transactions: SavingsTransactionItem[];
}

export interface MemberPassbookResponse {
  account: SavingsAccountSummary | null;
  transactions: SavingsTransactionItem[];
}

export interface LoanApplicationItem {
  id: number;
  applicationNumber: string;
  shgId: number;
  memberId: number;
  lenderCategory: string;
  lenderName: string;
  purpose: string;
  requestedPrincipal: string;
  annualInterestRate: string;
  tenureMonths: number;
  groupResolutionRef: string;
  status: string;
  member?: { id: number; fullName: string; systemMemberCode?: string } | null;
  shg?: { id: number; name: string; groupCode?: string } | null;
}

export interface EmiInstallmentItem {
  id: number;
  installmentNumber: number;
  dueDate: string;
  principalDue: string;
  interestDue: string;
  feeDue?: string;
  totalDue: string;
  status: string;
}

export interface LoanAccountItem {
  id: number;
  loanNumber: string;
  shgId: number;
  memberId: number;
  lenderCategory: string;
  lenderName: string;
  sanctionedPrincipal: string;
  outstandingPrincipal: string;
  outstandingInterest: string;
  annualInterestRate: string;
  tenureMonths: number;
  status: string;
  member?: { id: number; fullName: string } | null;
  shg?: { id: number; name: string } | null;
  loanApplication?: { purpose?: string } | null;
  schedules?: { id: number; installments?: EmiInstallmentItem[] }[];
}

export interface LoanScheduleResponse {
  loan: LoanAccountItem;
  schedule: { id: number; version: number; installments: EmiInstallmentItem[] } | null;
}

export interface PaymentRecordItem {
  id: number;
  paymentNumber: string;
  purposeType: string;
  amount: string;
  paymentMethod: string;
  paymentReference: string;
  paymentStatus: string;
  verificationStatus: string;
  createdAt: string;
}

export interface ReconciliationRunItem {
  id: number;
  runNumber: string;
  expectedTotal: string;
  recordedTotal: string;
  confirmedTotal: string;
  varianceAmount: string;
  status: string;
  matchedCount?: number;
  exceptionCount?: number;
}

export interface ReconciliationExceptionItem {
  id: number;
  exceptionType: string;
  paymentRef: string;
  expectedAmount: string;
  receivedAmount: string;
  status: string;
  resolutionNotes?: string | null;
}

export interface MeetingItem {
  id: number;
  meetingCode: string;
  title: string;
  meetingType: string;
  scheduledAt: string;
  venue: string;
  agenda: string;
  status: string;
  shg?: { id: number; groupCode: string; name: string } | null;
  _count?: { attendance: number; resolutions: number; actionItems: number };
}

export interface MeetingDetailItem extends MeetingItem {
  attendance?: {
    id: number;
    memberId: number;
    status: string;
    markedAt?: string;
    member?: { id: number; fullName: string; systemMemberCode: string } | null;
  }[];
  minutes?: {
    id: number;
    summary: string;
    createdAt?: string;
  }[];
  resolutions?: {
    id: number;
    resolutionNumber: string;
    subject: string;
    decisionText: string;
    status: string;
    votes?: { id: number; memberId: number; vote: string }[];
  }[];
  actionItems?: {
    id: number;
    title: string;
    assignedTo?: string | null;
    dueDate?: string | null;
    status: string;
  }[];
}

export interface SchemeItem {
  id: number;
  code: string;
  name: string;
  nameTe?: string | null;
  department: string;
  benefitSummary: string;
  eligibilityRules?: { id: number; ruleKey: string; ruleValue: string; description: string }[];
}

export interface SchemeApplicationItem {
  id: number;
  applicationNumber: string;
  status: string;
  departmentVerification: string;
  submittedAt: string;
  scheme: { code: string; name: string; nameTe?: string | null };
  shg?: { id: number; name: string; groupCode?: string } | null;
  member?: { id: number; fullName: string; systemMemberCode: string } | null;
}

export interface BenefitRecordItem {
  id: number;
  benefitType: string;
  amount: string;
  disbursementRef?: string | null;
  member?: { fullName: string; systemMemberCode: string } | null;
  schemeApplication?: { scheme?: { name: string; code: string } | null } | null;
}

export interface BusinessProfileItem {
  id: number;
  businessName: string;
  sector: string;
  status: string;
  shg?: { id: number; groupCode: string; name: string } | null;
  pnlSummary?: { revenue: string; expenses: string; netProfit: string };
  products?: { id: number; sku: string; name: string; stockQuantity: number; unit: string; unitPrice: string }[];
}

export interface TrainingCourseItem {
  id: number;
  code: string;
  title: string;
  category: string;
  durationHours: number;
  description: string;
  _count?: { enrollments: number };
}

export interface TrainingEnrollmentItem {
  id: number;
  progressPercent: number;
  status: string;
  course: { id: number; code: string; title: string; durationHours: number };
  member?: { id: number; fullName: string; systemMemberCode: string } | null;
  certificate?: { certificateNumber: string; issuedAt: string } | null;
}

export interface GrievanceItem {
  id: number;
  ticketNumber: string;
  category: string;
  priority: string;
  subject: string;
  description: string;
  status: string;
  createdAt: string;
  shg?: { id: number; groupCode: string; name: string } | null;
  member?: { id: number; systemMemberCode: string; fullName: string } | null;
}

export interface ApprovalRequestItem {
  id: number;
  entityType: string;
  entityId: number;
  status: string;
  createdAt: string;
  workflow?: { id: number; code: string; name: string; requireMakerChecker: boolean } | null;
  maker?: { id: number; username: string; fullName: string } | null;
}

export interface ReportsSummaryResponse {
  isDemoData: boolean;
  kpis: {
    totalShgs: number;
    activeShgs: number;
    pendingShgVerifications: number;
    totalMembers: number;
    pendingMemberVerifications: number;
    totalSavings: string;
    totalLoanPortfolio: string;
    outstandingLoans: string;
    outstandingPrincipal: string;
    outstandingInterest: string;
    monthlyCollectionTarget: string;
    collectionsReceived: string;
    pendingCollections: string;
    overdueRepaymentsCount: number;
    overdueAmount: string;
    schemeApplications: number;
    benefitsTracked: string;
    activeFieldOfficers: number;
    grievancesPending: number;
    dataSyncExceptions: number;
  };
  monthlyTrends: { month: string; target: number; collected: number; collectionRate: number }[];
  districtPerformance: {
    districtId: number;
    districtName: string;
    shgCount: number;
    memberCount: number;
    totalSavings: number;
    loanOutstanding: number;
  }[];
  loanPortfolioByCategory: { category: string; count: number; outstanding: number }[];
  recentMeetings: MeetingItem[];
}

export interface MemberDashboardPayload {
  empty?: boolean;
  member: {
    id: number;
    publicId: string;
    systemMemberCode: string;
    fullName: string;
    fullNameTe?: string | null;
    membershipStatus: string;
    verificationStatus: string;
    phoneMasked: string;
  };
  shg: {
    id: number;
    groupCode: string;
    name: string;
    nameTe?: string | null;
    classification: string;
    formationDate: string;
    monthlySavingsTarget: string;
    verificationStatus: string;
    district: { name: string };
    mandal: { name: string };
    village?: { name: string } | null;
    panchayat?: { name: string } | null;
    ulb?: { name: string } | null;
    leadership: { designation: string; member: { fullName: string; systemMemberCode: string } }[];
  } | null;
  summary: {
    totalSavings: string;
    activeLoansCount: number;
    outstandingLoanBalance: string;
    nextEmi: {
      installmentNumber: number;
      dueDate: string;
      totalDue: string;
      principalDue: string;
      interestDue: string;
      loanNumber: string;
      lenderName: string;
      status: string;
    } | null;
  };
  recentSavingsTx: SavingsTransactionItem[];
  recentPayments: PaymentRecordItem[];
  upcomingMeetings: MeetingItem[];
  schemeApplications: SchemeApplicationItem[];
  trainingEnrollments: TrainingEnrollmentItem[];
  grievances: GrievanceItem[];
  notifications: NotificationItem[];
}

export interface IntegrationConfigItem {
  id: number;
  providerCode: string;
  providerName: string;
  adapterMode: string;
  lastSyncAt?: string | null;
  notes?: string | null;
  jobs?: { id: number; jobCode: string; recordsProcessed: number; recordsFailed: number; status: string }[];
}

export interface NotificationItem {
  id: number;
  category: string;
  title: string;
  titleTe?: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  items: NotificationItem[];
  unreadCount: number;
}

export interface FieldOfficerProfile {
  id: number;
  employeeCode: string;
  cadre: string;
  user?: { fullName: string; fullNameTe?: string | null; username: string } | null;
  district?: { id: number; name: string } | null;
  mandal?: { id: number; name: string } | null;
  assignments?: { id: number; village?: { name: string } | null; shg?: { id: number; name: string } | null }[];
  visits?: { id: number; visitDate: string; purpose: string; status: string; shg?: { name: string; groupCode: string } | null }[];
  inspections?: { id: number; inspectionDate: string; score: number; riskLevel: string; findings: string; shg?: { name: string } | null }[];
  tasks?: { id: number; title: string; status: string; dueDate: string }[];
}

export interface SyncConflictItem {
  id: number;
  conflictReason: string;
  resolutionStatus: string;
  offlineSyncEvent?: { deviceId: string; clientEventUuid: string } | null;
}

export interface FieldDashboardResponse {
  officers: FieldOfficerProfile[];
  openConflicts: SyncConflictItem[];
}

export interface SyncBatchResponse {
  processed: number;
  results: {
    clientEventUuid: string;
    status: 'SYNCED' | 'DUPLICATE_IGNORED' | 'CONFLICT' | 'FAILED';
    reason?: string;
  }[];
}

export interface UserAccountItem {
  id: number;
  publicId: string;
  username: string;
  email?: string | null;
  fullName: string;
  fullNameTe?: string | null;
  preferredLanguage: LanguageCode;
  isActive: boolean;
  userRoles?: { role?: { code: RoleCode; name: string } | null }[];
  geographicScopes?: { scopeLevel: string; district?: { name: string } | null }[];
}

export interface RoleItem {
  id: number;
  code: RoleCode;
  name: string;
  nameTe?: string | null;
}

export interface AuditLogItem {
  id: number;
  createdAt: string;
  actorUsername: string;
  action: string;
  entityType: string;
  entityId: string | number;
  requestId?: string | null;
}

export interface SystemSettingItem {
  id: number;
  settingKey: string;
  settingValue: string;
  category: string;
}
