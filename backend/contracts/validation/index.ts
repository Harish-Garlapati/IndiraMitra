import { z } from 'zod';

export const moneyStringSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'Amount must be a positive decimal with up to 2 decimal places')
  .refine((v) => Number(v) > 0, 'Amount must be greater than zero');

export const optionalMoneyStringSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'Amount must be a non-negative decimal with up to 2 decimal places');

export const loginSchema = z.object({
  username: z.string().trim().min(3).max(80),
  password: z.string().min(6).max(128),
  deviceInfo: z.string().max(191).optional(),
});

export const createShgSchema = z.object({
  name: z.string().trim().min(3).max(150),
  nameTe: z.string().trim().max(150).optional(),
  groupCode: z.string().trim().min(4).max(50),
  externalGovId: z.string().trim().max(80).optional(),
  classification: z.enum(['RURAL', 'URBAN']),
  formationDate: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  monthlySavingsTarget: moneyStringSchema,
  stateId: z.number().int().positive(),
  districtId: z.number().int().positive(),
  mandalId: z.number().int().positive(),
  villageId: z.number().int().positive().optional(),
  panchayatId: z.number().int().positive().optional(),
  ulbId: z.number().int().positive().optional(),
  meetingFrequency: z.enum(['WEEKLY', 'FORTNIGHTLY', 'MONTHLY']).default('MONTHLY'),
  meetingDayOfMonth: z.number().int().min(1).max(28).default(10),
});

export const createMemberSchema = z.object({
  shgId: z.number().int().positive(),
  fullName: z.string().trim().min(2).max(150),
  fullNameTe: z.string().trim().max(150).optional(),
  guardianName: z.string().trim().min(2).max(150),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Must be a valid 10-digit synthetic/Indian mobile pattern'),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(['FEMALE', 'OTHER']).default('FEMALE'),
  socialCategory: z.enum(['SC', 'ST', 'BC', 'OC', 'MINORITY']).default('BC'),
  designation: z.enum(['MEMBER', 'PRESIDENT', 'SECRETARY', 'TREASURER']).default('MEMBER'),
  consentAccepted: z.boolean().refine((v) => v === true, 'DPDP privacy consent is required'),
  bankName: z.string().trim().max(120).optional(),
  bankIfsc: z.string().trim().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/).optional(),
  bankAccountNumber: z.string().trim().min(6).max(20).optional(),
});

export const savingsCollectionSchema = z.object({
  shgId: z.number().int().positive(),
  memberId: z.number().int().positive(),
  amount: moneyStringSchema,
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'ADJUSTMENT']),
  transactionReference: z.string().trim().min(4).max(100),
  collectionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  remarks: z.string().trim().max(300).optional(),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export const financialAdjustmentSchema = z.object({
  originalTransactionId: z.number().int().positive(),
  adjustmentType: z.enum(['REVERSAL', 'CORRECTION_CREDIT', 'CORRECTION_DEBIT']),
  amount: moneyStringSchema,
  reason: z.string().trim().min(10).max(500),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export const loanApplicationSchema = z.object({
  shgId: z.number().int().positive(),
  memberId: z.number().int().positive(),
  lenderCategory: z.enum(['INTERNAL_SHG', 'BANK_LINKED', 'STREE_NIDHI', 'MF_PARTNER']),
  lenderName: z.string().trim().min(2).max(150),
  purpose: z.string().trim().min(5).max(300),
  requestedPrincipal: moneyStringSchema,
  annualInterestRate: z.string().regex(/^\d+(\.\d{1,2})?$/),
  tenureMonths: z.number().int().min(3).max(60),
  groupResolutionRef: z.string().trim().min(3).max(100),
  resolutionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const loanRepaymentSchema = z.object({
  loanAccountId: z.number().int().positive(),
  amount: moneyStringSchema,
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'AUTO_DEBIT']),
  paymentReference: z.string().trim().min(4).max(100),
  repaymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  feePortion: optionalMoneyStringSchema.default('0.00'),
  remarks: z.string().trim().max(300).optional(),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export const createPaymentSchema = z.object({
  shgId: z.number().int().positive().optional(),
  memberId: z.number().int().positive().optional(),
  purposeType: z.enum(['SAVINGS', 'LOAN_REPAYMENT', 'FEE', 'BUSINESS_ORDER', 'OTHER']),
  purposeRefId: z.number().int().positive().optional(),
  amount: moneyStringSchema,
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER']),
  paymentReference: z.string().trim().min(4).max(100),
  providerName: z.string().trim().max(80).default('SANDBOX_UPI'),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export const createMeetingSchema = z.object({
  shgId: z.number().int().positive(),
  title: z.string().trim().min(4).max(180),
  meetingType: z.enum(['REGULAR_MONTHLY', 'SPECIAL_LOAN', 'AUDIT_REVIEW', 'TRAINING']),
  scheduledAt: z.string().datetime(),
  venue: z.string().trim().min(2).max(180),
  agenda: z.string().trim().min(5).max(1000),
});

export const createGrievanceSchema = z.object({
  shgId: z.number().int().positive().optional(),
  memberId: z.number().int().positive().optional(),
  category: z.enum([
    'SAVINGS_DISCREPANCY',
    'LOAN_DELAY',
    'EMI_DISPUTE',
    'SCHEME_ELIGIBILITY',
    'MEETING_GOVERNANCE',
    'FIELD_SUPPORT',
    'TECHNICAL',
  ]),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  subject: z.string().trim().min(5).max(180),
  description: z.string().trim().min(10).max(2000),
  supportingDocRef: z.string().trim().max(255).optional(),
});

export const offlineSyncEventSchema = z.object({
  clientEventUuid: z.string().uuid(),
  deviceId: z.string().trim().min(4).max(100),
  eventType: z.enum(['SAVINGS_COLLECTION', 'MEETING_ATTENDANCE', 'FIELD_VISIT', 'MEMBER_VERIFICATION']),
  clientCreatedAt: z.string().datetime(),
  payload: z.record(z.unknown()),
});
