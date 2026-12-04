import { PrismaClient } from '@prisma/client';
import * as crypto from 'node:crypto';

export type SeedPrismaClient = PrismaClient;

export interface GeographySeedContext {
  stateId: number;
  wglDistId: number;
  nlgDistId: number;
  krmDistId: number;
  mNarsampetId: number;
  mHanamkondaId: number;
  mMiryalagudaId: number;
  mDevarakondaId: number;
  mHuzurabadId: number;
  pMadikondaId: number;
  pKomatipallyId: number;
  pVemulapallyId: number;
  pChintapallyId: number;
  pBornapallyId: number;
  vMadikondaId: number;
  vKomatipallyId: number;
  vVemulapallyId: number;
  vChintapallyId: number;
  vBornapallyId: number;
  ulbWarangalId: number;
  ulbKarimnagarId: number;
}

export interface OrganizationsSeedContext {
  orgId: number;
  accCashId: number;
  accBankId: number;
  accSavingsLiabId: number;
  accLoanAssetId: number;
  accExtLoanLiabId: number;
  accIntIncomeId: number;
  accFeeIncomeId: number;
}

export interface SeededShgSummary {
  id: number;
  groupCode: string;
  name: string;
  target: string;
  districtId: number;
  mandalId: number;
  villageId: number | null;
}

export interface SeededMemberSummary {
  id: number;
  shgId: number;
  fullName: string;
  fullNameTe: string;
  code: string;
  designation: string;
}

export interface DemoUsersSeedContext {
  superAdminId: number;
  stateAdminId: number;
  distWarangalId: number;
  financeAdminId: number;
  loanAdminId: number;
  foUser1Id: number;
  memberUser1Id: number;
}

export function encryptDemoField(plaintext: string): string {
  const keyHex = process.env.PII_ENCRYPTION_KEY || '0'.repeat(64);
  const key = Buffer.from(keyHex.slice(0, 64), 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function maskPhone(phone: string): string {
  return `XXXXXX${phone.slice(-4)}`;
}
