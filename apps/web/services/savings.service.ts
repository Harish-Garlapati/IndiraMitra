import { apiFetch, buildQuery } from '@/lib/api';
import type {
  FinancialAdjustmentDto,
  MemberPassbookResponse,
  SavingsAccountSummary,
  SavingsCollectionDto,
  ShgLedgerResponse,
} from './types';

export const savingsService = {
  listAccounts: (shgId?: number) =>
    apiFetch<SavingsAccountSummary[]>(`/savings/accounts${buildQuery({ shgId })}`),

  getShgLedger: (shgId: number) => apiFetch<ShgLedgerResponse>(`/savings/ledger/${shgId}`),

  getMemberPassbook: (memberId: number) =>
    apiFetch<MemberPassbookResponse>(`/savings/member/${memberId}`),

  recordCollection: (payload: SavingsCollectionDto) =>
    apiFetch<{ transaction: unknown; receipt: unknown; memberBalanceAfter: string }>(
      '/savings/collections',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  createAdjustment: (payload: FinancialAdjustmentDto) =>
    apiFetch<{ adjustment: unknown; memberBalanceAfter: string }>('/savings/adjustments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
