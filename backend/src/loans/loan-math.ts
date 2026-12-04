import { decimalStringToPaise, paiseToDecimalString } from '../../contracts/shared-types';

export interface GeneratedInstallment {
  installmentNumber: number;
  dueDate: Date;
  principalDue: string;
  interestDue: string;
  feeDue: string;
  totalDue: string;
}

export interface GeneratedScheduleResult {
  totalPrincipal: string;
  totalInterest: string;
  installments: GeneratedInstallment[];
}

/**
 * Generates an exact paise-balanced EMI schedule with separate principal and interest components.
 * Uses flat annual simple-interest allocation across tenureMonths with last-installment rounding adjustment
 * so sum(principalDue) === principal and sum(interestDue) === totalInterest to the exact paisa.
 */
export function generateLoanEmiSchedule(params: {
  principal: string;
  annualInterestRate: string;
  tenureMonths: number;
  startDate: Date;
}): GeneratedScheduleResult {
  const principalPaise = decimalStringToPaise(params.principal);
  if (principalPaise <= 0n) throw new Error('Principal must be positive');
  if (params.tenureMonths < 1) throw new Error('Tenure months must be at least 1');

  // annualInterestRate in basis points (e.g., "12.00" -> 1200 bps)
  const rateBps = decimalStringToPaise(params.annualInterestRate);
  const totalInterestPaise =
    (principalPaise * rateBps * BigInt(params.tenureMonths)) / (12n * 10000n);

  const monthsBig = BigInt(params.tenureMonths);
  const basePrincipal = principalPaise / monthsBig;
  const baseInterest = totalInterestPaise / monthsBig;

  let remPrincipal = principalPaise;
  let remInterest = totalInterestPaise;
  const installments: GeneratedInstallment[] = [];

  for (let i = 1; i <= params.tenureMonths; i++) {
    const isLast = i === params.tenureMonths;
    const pDue = isLast ? remPrincipal : basePrincipal;
    const iDue = isLast ? remInterest : baseInterest;
    remPrincipal -= pDue;
    remInterest -= iDue;

    const dueDate = new Date(params.startDate);
    dueDate.setMonth(dueDate.getMonth() + i);

    installments.push({
      installmentNumber: i,
      dueDate,
      principalDue: paiseToDecimalString(pDue),
      interestDue: paiseToDecimalString(iDue),
      feeDue: '0.00',
      totalDue: paiseToDecimalString(pDue + iDue),
    });
  }

  return {
    totalPrincipal: paiseToDecimalString(principalPaise),
    totalInterest: paiseToDecimalString(totalInterestPaise),
    installments,
  };
}

export interface OpenEmiSlice {
  id: number;
  principalDue: string;
  interestDue: string;
  feeDue: string;
  principalPaid: string;
  interestPaid: string;
  feePaid: string;
}

export interface EmiAllocationDecision {
  emiId: number;
  feeAllocatedPaise: bigint;
  interestAllocatedPaise: bigint;
  principalAllocatedPaise: bigint;
  nextStatus: 'PENDING' | 'PARTIAL' | 'PAID';
}

/**
 * Allocates a repayment across open EMIs chronologically:
 * Priority per installment: Fees -> Interest -> Principal.
 */
export function allocateRepaymentAcrossEmis(
  repaymentAmountPaise: bigint,
  openEmis: OpenEmiSlice[],
): {
  allocations: EmiAllocationDecision[];
  totalFeePaise: bigint;
  totalInterestPaise: bigint;
  totalPrincipalPaise: bigint;
  unappliedPaise: bigint;
} {
  let remaining = repaymentAmountPaise;
  const allocations: EmiAllocationDecision[] = [];
  let totalFeePaise = 0n;
  let totalInterestPaise = 0n;
  let totalPrincipalPaise = 0n;

  for (const emi of openEmis) {
    if (remaining <= 0n) break;

    const feeRem = decimalStringToPaise(emi.feeDue) - decimalStringToPaise(emi.feePaid);
    const intRem = decimalStringToPaise(emi.interestDue) - decimalStringToPaise(emi.interestPaid);
    const prinRem = decimalStringToPaise(emi.principalDue) - decimalStringToPaise(emi.principalPaid);

    const feeAlloc = feeRem > 0n ? (remaining >= feeRem ? feeRem : remaining) : 0n;
    remaining -= feeAlloc;

    const intAlloc = intRem > 0n ? (remaining >= intRem ? intRem : remaining) : 0n;
    remaining -= intAlloc;

    const prinAlloc = prinRem > 0n ? (remaining >= prinRem ? prinRem : remaining) : 0n;
    remaining -= prinAlloc;

    if (feeAlloc > 0n || intAlloc > 0n || prinAlloc > 0n) {
      const fullyPaid = feeAlloc === feeRem && intAlloc === intRem && prinAlloc === prinRem;
      allocations.push({
        emiId: emi.id,
        feeAllocatedPaise: feeAlloc,
        interestAllocatedPaise: intAlloc,
        principalAllocatedPaise: prinAlloc,
        nextStatus: fullyPaid ? 'PAID' : 'PARTIAL',
      });
      totalFeePaise += feeAlloc;
      totalInterestPaise += intAlloc;
      totalPrincipalPaise += prinAlloc;
    }
  }

  return {
    allocations,
    totalFeePaise,
    totalInterestPaise,
    totalPrincipalPaise,
    unappliedPaise: remaining,
  };
}
