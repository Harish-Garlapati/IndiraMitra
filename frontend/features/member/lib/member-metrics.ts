import type { LoanAccountItem, SavingsTransactionItem } from '@/services';

export function decimalToPaise(raw?: string | number | null): bigint {
  if (raw === undefined || raw === null) return 0n;
  const cleaned = String(raw).trim();
  if (!cleaned) return 0n;
  const negative = cleaned.startsWith('-');
  const unsigned = negative ? cleaned.slice(1) : cleaned;
  const [wholePart = '0', fracPart = ''] = unsigned.split('.');
  const digitsWhole = wholePart.replace(/[^0-9]/g, '') || '0';
  const digitsFrac = fracPart.replace(/[^0-9]/g, '').padEnd(2, '0').slice(0, 2);
  const value = BigInt(digitsWhole) * 100n + BigInt(digitsFrac);
  return negative ? -value : value;
}

export function paiseToRupeesString(paise: bigint): string {
  const negative = paise < 0n;
  const abs = negative ? -paise : paise;
  const whole = abs / 100n;
  const frac = String(abs % 100n).padStart(2, '0');
  return `${negative ? '-' : ''}${whole}.${frac}`;
}

export interface SavingsBreakdown {
  accountBalancePaise: bigint;
  verifiedAvailablePaise: bigint;
  pendingDepositsPaise: bigint;
  currentMonthPaise: bigint;
  currentMonthLabel: string | null;
  depositsCount: number;
  pendingCount: number;
  reversalsCount: number;
}

export function computeSavingsBreakdown(
  accountBalance: string | undefined | null,
  transactions: SavingsTransactionItem[],
): SavingsBreakdown {
  const accountBalancePaise = decimalToPaise(accountBalance);
  let pendingDepositsPaise = 0n;
  let depositsCount = 0;
  let pendingCount = 0;
  let reversalsCount = 0;

  const monthlyMap = new Map<string, bigint>();

  for (const tx of transactions) {
    const amt = decimalToPaise(tx.amount);
    if (tx.transactionType === 'REVERSAL' || tx.transactionType === 'ADJUSTMENT' || amt < 0n) {
      reversalsCount += 1;
    } else if (tx.transactionType === 'DEPOSIT') {
      depositsCount += 1;
      if (tx.verificationStatus === 'PENDING') {
        pendingCount += 1;
        if (amt > 0n) pendingDepositsPaise += amt;
      } else if (tx.verificationStatus === 'VERIFIED' && !tx.isReversed) {
        const ym = tx.transactionDate.slice(0, 7);
        monthlyMap.set(ym, (monthlyMap.get(ym) ?? 0n) + amt);
      }
    }
  }

  const nowYm = new Date().toISOString().slice(0, 7);
  let currentMonthLabel: string | null = nowYm;
  let currentMonthPaise = monthlyMap.get(nowYm) ?? 0n;
  if (currentMonthPaise === 0n && monthlyMap.size > 0) {
    const sortedMonths = Array.from(monthlyMap.keys()).sort().reverse();
    currentMonthLabel = sortedMonths[0];
    currentMonthPaise = monthlyMap.get(currentMonthLabel) ?? 0n;
  }

  const verifiedAvailablePaise =
    accountBalancePaise >= pendingDepositsPaise ? accountBalancePaise - pendingDepositsPaise : 0n;

  return {
    accountBalancePaise,
    verifiedAvailablePaise,
    pendingDepositsPaise,
    currentMonthPaise,
    currentMonthLabel,
    depositsCount,
    pendingCount,
    reversalsCount,
  };
}

export interface LoanPortfolioMetrics {
  activeLoans: LoanAccountItem[];
  overdueLoans: LoanAccountItem[];
  closedLoans: LoanAccountItem[];
  outstandingPrincipalPaise: bigint;
  sanctionedPrincipalPaise: bigint;
  repaidPrincipalPaise: bigint;
  repaymentProgressPct: number;
}

export function computeLoanMetrics(loans: LoanAccountItem[]): LoanPortfolioMetrics {
  const activeLoans = loans.filter((l) => l.status === 'ACTIVE' || l.status === 'OVERDUE');
  const overdueLoans = activeLoans.filter((l) => l.status === 'OVERDUE');
  const closedLoans = loans.filter((l) => l.status === 'CLOSED');

  let outstandingPrincipalPaise = 0n;
  let sanctionedPrincipalPaise = 0n;
  for (const loan of activeLoans) {
    outstandingPrincipalPaise += decimalToPaise(loan.outstandingPrincipal);
    sanctionedPrincipalPaise += decimalToPaise(loan.sanctionedPrincipal);
  }

  const repaidPrincipalPaise =
    sanctionedPrincipalPaise > outstandingPrincipalPaise
      ? sanctionedPrincipalPaise - outstandingPrincipalPaise
      : 0n;

  const repaymentProgressPct =
    sanctionedPrincipalPaise > 0n
      ? Math.min(100, Math.round(Number((repaidPrincipalPaise * 10000n) / sanctionedPrincipalPaise) / 100))
      : 0;

  return {
    activeLoans,
    overdueLoans,
    closedLoans,
    outstandingPrincipalPaise,
    sanctionedPrincipalPaise,
    repaidPrincipalPaise,
    repaymentProgressPct,
  };
}

export interface MonthlySavingsPoint {
  monthKey: string;
  label: string;
  verifiedRupees: number;
  pendingRupees: number;
}

const MONTH_SHORT_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeMonthlySavingsSeries(
  transactions: SavingsTransactionItem[],
  maxMonths = 6,
): MonthlySavingsPoint[] {
  const buckets = new Map<string, { verifiedPaise: bigint; pendingPaise: bigint }>();

  for (const tx of transactions) {
    if (tx.isReversed || tx.transactionType !== 'DEPOSIT') continue;
    const amt = decimalToPaise(tx.amount);
    if (amt <= 0n) continue;
    const ym = tx.transactionDate.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(ym)) continue;

    const bucket = buckets.get(ym) ?? { verifiedPaise: 0n, pendingPaise: 0n };
    if (tx.verificationStatus === 'VERIFIED') {
      bucket.verifiedPaise += amt;
    } else if (tx.verificationStatus === 'PENDING') {
      bucket.pendingPaise += amt;
    }
    buckets.set(ym, bucket);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-maxMonths)
    .map(([monthKey, val]) => {
      const [yearStr, monthStr] = monthKey.split('-');
      const monthIdx = Math.max(0, Math.min(11, Number(monthStr) - 1));
      const shortYear = yearStr.slice(-2);
      return {
        monthKey,
        label: `${MONTH_SHORT_NAMES[monthIdx]} '${shortYear}`,
        verifiedRupees: Number(val.verifiedPaise) / 100,
        pendingRupees: Number(val.pendingPaise) / 100,
      };
    });
}
