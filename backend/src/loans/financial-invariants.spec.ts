import {
  addDecimalStrings,
  decimalStringToPaise,
  paiseToDecimalString,
  subtractDecimalStrings,
} from '../../contracts/shared-types';
import { allocateRepaymentAcrossEmis, generateLoanEmiSchedule } from './loan-math';

describe('Financial Invariants & Fixed-Point Paise Regression Suite', () => {
  it('avoids IEEE-754 floating point errors across currency arithmetic', () => {
    expect(addDecimalStrings('0.10', '0.20')).toBe('0.30');
    expect(subtractDecimalStrings('1000.00', '333.33')).toBe('666.67');
    expect(decimalStringToPaise('999999999.99')).toBe(99999999999n);
    expect(paiseToDecimalString(-150n)).toBe('-1.50');
  });

  it('conserves total principal and interest across non-divisible tenures cleanly to the exact paisa', () => {
    for (const tenure of [5, 7, 11, 13, 17]) {
      const schedule = generateLoanEmiSchedule({
        principal: '100000.00',
        annualInterestRate: '11.35',
        tenureMonths: tenure,
        startDate: new Date('2026-01-10T00:00:00Z'),
      });

      const sumPrincipal = schedule.installments.reduce(
        (acc, i) => acc + decimalStringToPaise(i.principalDue),
        0n,
      );
      const sumInterest = schedule.installments.reduce(
        (acc, i) => acc + decimalStringToPaise(i.interestDue),
        0n,
      );

      expect(sumPrincipal).toBe(decimalStringToPaise(schedule.totalPrincipal));
      expect(sumInterest).toBe(decimalStringToPaise(schedule.totalInterest));
    }
  });

  it('allocates repayment in strict Fee -> Interest -> Principal order without over-application', () => {
    const alloc = allocateRepaymentAcrossEmis(decimalStringToPaise('1500.00'), [
      {
        id: 101,
        feeDue: '100.00',
        interestDue: '500.00',
        principalDue: '2000.00',
        feePaid: '0.00',
        interestPaid: '0.00',
        principalPaid: '0.00',
      },
      {
        id: 102,
        feeDue: '0.00',
        interestDue: '500.00',
        principalDue: '2000.00',
        feePaid: '0.00',
        interestPaid: '0.00',
        principalPaid: '0.00',
      },
    ]);

    expect(alloc.totalFeePaise).toBe(10000n);
    expect(alloc.totalInterestPaise).toBe(50000n);
    expect(alloc.totalPrincipalPaise).toBe(90000n);
    expect(alloc.unappliedPaise).toBe(0n);
    expect(alloc.allocations[0]).toMatchObject({
      emiId: 101,
      nextStatus: 'PARTIAL',
    });
  });

  it('tracks excess overpayment in unappliedPaise instead of creating negative balances', () => {
    const alloc = allocateRepaymentAcrossEmis(decimalStringToPaise('5000.00'), [
      {
        id: 201,
        feeDue: '0.00',
        interestDue: '200.00',
        principalDue: '1000.00',
        feePaid: '0.00',
        interestPaid: '0.00',
        principalPaid: '0.00',
      },
    ]);

    expect(alloc.totalInterestPaise).toBe(20000n);
    expect(alloc.totalPrincipalPaise).toBe(100000n);
    expect(alloc.unappliedPaise).toBe(380000n);
  });
});
