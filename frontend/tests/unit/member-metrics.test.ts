import { describe, expect, it } from 'vitest';
import {
  computeLoanMetrics,
  computeMonthlySavingsSeries,
  computeSavingsBreakdown,
  decimalToPaise,
  paiseToRupeesString,
} from '@/features/member/lib/member-metrics';
import type { LoanAccountItem, SavingsTransactionItem } from '@/services';

describe('Member PWA metrics helpers', () => {
  it('computes verified vs pending vs reversal breakdown cleanly without float drift', () => {
    expect(decimalToPaise('1500.50')).toBe(150050n);
    expect(decimalToPaise('-500.00')).toBe(-50000n);
    expect(paiseToRupeesString(150050n)).toBe('1500.50');

    const txs = [
      {
        id: 1,
        transactionNumber: 'SAV-1',
        transactionType: 'DEPOSIT',
        amount: '500.00',
        balanceAfter: '500.00',
        paymentMethod: 'CASH',
        transactionReference: 'REF-1',
        transactionDate: '2026-12-01T00:00:00Z',
        verificationStatus: 'VERIFIED',
        isReversed: false,
      },
      {
        id: 2,
        transactionNumber: 'SAV-2',
        transactionType: 'DEPOSIT',
        amount: '300.00',
        balanceAfter: '800.00',
        paymentMethod: 'UPI',
        transactionReference: 'REF-2',
        transactionDate: '2026-12-02T00:00:00Z',
        verificationStatus: 'PENDING',
        isReversed: false,
      },
      {
        id: 3,
        transactionNumber: 'ADJ-3',
        transactionType: 'REVERSAL',
        amount: '-100.00',
        balanceAfter: '700.00',
        paymentMethod: 'CASH',
        transactionReference: 'REF-3',
        transactionDate: '2026-12-03T00:00:00Z',
        verificationStatus: 'VERIFIED',
        isReversed: false,
      },
    ] as SavingsTransactionItem[];

    const res = computeSavingsBreakdown('700.00', txs);
    expect(res.verifiedAvailablePaise).toBe(40000n);
    expect(res.pendingDepositsPaise).toBe(30000n);
    expect(res.currentMonthPaise).toBe(50000n);
    expect(res.depositsCount).toBe(2);
    expect(res.pendingCount).toBe(1);
    expect(res.reversalsCount).toBe(1);
  });

  it('computes active/overdue loans and repayment percentage from API balances', () => {
    const loans = [
      {
        id: 1,
        loanNumber: 'LN-1',
        shgId: 1,
        memberId: 1,
        lenderCategory: 'STREE_NIDHI',
        lenderName: 'Stree Nidhi',
        sanctionedPrincipal: '50000.00',
        outstandingPrincipal: '30000.00',
        outstandingInterest: '1200.00',
        annualInterestRate: '12.00',
        tenureMonths: 12,
        status: 'ACTIVE',
      },
      {
        id: 2,
        loanNumber: 'LN-2',
        shgId: 1,
        memberId: 1,
        lenderCategory: 'INTERNAL_SHG',
        lenderName: 'Internal SHG',
        sanctionedPrincipal: '10000.00',
        outstandingPrincipal: '5000.00',
        outstandingInterest: '300.00',
        annualInterestRate: '12.00',
        tenureMonths: 6,
        status: 'OVERDUE',
      },
    ] as LoanAccountItem[];

    const metrics = computeLoanMetrics(loans);
    expect(metrics.activeLoans).toHaveLength(2);
    expect(metrics.overdueLoans).toHaveLength(1);
    expect(paiseToRupeesString(metrics.outstandingPrincipalPaise)).toBe('35000.00');
    // (60000 - 35000) / 60000 = 41.67% -> rounded integer 42%
    expect(metrics.repaymentProgressPct).toBe(42);
  });

  it('aggregates monthly verified vs pending deposits into chronological trend points', () => {
    const txs = [
      {
        id: 1,
        transactionNumber: 'S1',
        transactionType: 'DEPOSIT',
        amount: '500.00',
        balanceAfter: '500.00',
        paymentMethod: 'CASH',
        transactionReference: 'R1',
        transactionDate: '2026-10-10T00:00:00Z',
        verificationStatus: 'VERIFIED',
        isReversed: false,
      },
      {
        id: 2,
        transactionNumber: 'S2',
        transactionType: 'DEPOSIT',
        amount: '500.00',
        balanceAfter: '1000.00',
        paymentMethod: 'UPI',
        transactionReference: 'R2',
        transactionDate: '2026-11-12T00:00:00Z',
        verificationStatus: 'PENDING',
        isReversed: false,
      },
      {
        id: 3,
        transactionNumber: 'S3',
        transactionType: 'REVERSAL',
        amount: '-500.00',
        balanceAfter: '500.00',
        paymentMethod: 'CASH',
        transactionReference: 'R3',
        transactionDate: '2026-11-15T00:00:00Z',
        verificationStatus: 'VERIFIED',
        isReversed: false,
      },
    ] as SavingsTransactionItem[];

    const series = computeMonthlySavingsSeries(txs, 6);
    expect(series).toEqual([
      { monthKey: '2026-10', label: "Oct '26", verifiedRupees: 500, pendingRupees: 0 },
      { monthKey: '2026-11', label: "Nov '26", verifiedRupees: 0, pendingRupees: 500 },
    ]);
  });
});
