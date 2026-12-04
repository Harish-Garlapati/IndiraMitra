import {
  addDecimalStrings,
  decimalStringToPaise,
  formatINR,
  maskBankAccount,
  paiseToDecimalString,
  subtractDecimalStrings,
} from '../../contracts/shared-types';
import { allocateRepaymentAcrossEmis, generateLoanEmiSchedule } from './loan-math';

describe('Financial Math & Loan Amortization Engine (Exact Integer Paise)', () => {
  it('converts and adds/subtracts currency strings without IEEE-754 float drift', () => {
    expect(addDecimalStrings('0.10', '0.20')).toBe('0.30');
    expect(subtractDecimalStrings('1000.00', '333.33')).toBe('666.67');
    expect(decimalStringToPaise('4666.66')).toBe(466666n);
    expect(paiseToDecimalString(466666n)).toBe('4666.66');
    expect(formatINR('50000.00')).toBe('₹50,000.00');
    expect(maskBankAccount('620040001001')).toBe('XXXXXXXX1001');
  });

  it('generates exact balanced principal & interest schedule summing to exact totals', () => {
    const schedule = generateLoanEmiSchedule({
      principal: '50000.00',
      annualInterestRate: '12.00',
      tenureMonths: 12,
      startDate: new Date('2026-07-01'),
    });

    expect(schedule.totalPrincipal).toBe('50000.00');
    expect(schedule.totalInterest).toBe('6000.00');
    expect(schedule.installments).toHaveLength(12);

    const sumPrincipal = schedule.installments.reduce(
      (acc, i) => acc + decimalStringToPaise(i.principalDue),
      0n,
    );
    const sumInterest = schedule.installments.reduce(
      (acc, i) => acc + decimalStringToPaise(i.interestDue),
      0n,
    );

    expect(paiseToDecimalString(sumPrincipal)).toBe('50000.00');
    expect(paiseToDecimalString(sumInterest)).toBe('6000.00');
  });

  it('allocates repayments chronologically in Fees -> Interest -> Principal order', () => {
    const openEmis = [
      {
        id: 1,
        principalDue: '1000.00',
        interestDue: '100.00',
        feeDue: '50.00',
        principalPaid: '0.00',
        interestPaid: '0.00',
        feePaid: '0.00',
      },
      {
        id: 2,
        principalDue: '1000.00',
        interestDue: '100.00',
        feeDue: '0.00',
        principalPaid: '0.00',
        interestPaid: '0.00',
        feePaid: '0.00',
      },
    ];

    // Partial payment of ₹550 -> pays ₹50 fee + ₹100 interest + ₹400 principal on EMI #1
    const partial = allocateRepaymentAcrossEmis(decimalStringToPaise('550.00'), openEmis);
    expect(partial.totalFeePaise).toBe(5000n);
    expect(partial.totalInterestPaise).toBe(10000n);
    expect(partial.totalPrincipalPaise).toBe(40000n);
    expect(partial.allocations[0].nextStatus).toBe('PARTIAL');
    expect(partial.unappliedPaise).toBe(0n);

    // Full payoff across both EMIs -> ₹2,250.00 total
    const full = allocateRepaymentAcrossEmis(decimalStringToPaise('2250.00'), openEmis);
    expect(full.allocations).toHaveLength(2);
    expect(full.allocations[0].nextStatus).toBe('PAID');
    expect(full.allocations[1].nextStatus).toBe('PAID');
    expect(full.unappliedPaise).toBe(0n);
  });
});
