import * as crypto from 'node:crypto';
import { decimalStringToPaise, paiseToDecimalString } from '../../contracts/shared-types';
import {
  DemoUsersSeedContext,
  SeedPrismaClient,
  SeededMemberSummary,
} from './seed-types';

export async function seedLoans(
  prisma: SeedPrismaClient,
  allMembers: SeededMemberSummary[],
  users: DemoUsersSeedContext,
) {
  const loanSpecs = [
    { memIdx: 0, cat: 'STREE_NIDHI', lender: 'Stree Nidhi Credit Co-op (Demo Record)', purpose: 'Tailoring Unit Expansion', principal: '50000.00', rate: '12.00', months: 12, status: 'ACTIVE', paidEmis: 4 },
    { memIdx: 1, cat: 'BANK_LINKED', lender: 'Telangana Grameena Bank (Demo Record)', purpose: 'Dairy Buffalo Purchase', principal: '60000.00', rate: '11.50', months: 12, status: 'ACTIVE', paidEmis: 3 },
    { memIdx: 10, cat: 'INTERNAL_SHG', lender: 'Kiranmai SHG Internal Corpus', purpose: 'Kirana Micro-Store Inventory', principal: '24000.00', rate: '12.00', months: 12, status: 'OVERDUE', paidEmis: 2 },
    { memIdx: 20, cat: 'STREE_NIDHI', lender: 'Stree Nidhi Credit Co-op (Demo Record)', purpose: 'Spice Grinding Equipment', principal: '36000.00', rate: '12.00', months: 12, status: 'ACTIVE', paidEmis: 5 },
    { memIdx: 60, cat: 'BANK_LINKED', lender: 'State Bank Demo Linkage', purpose: 'Millet Processing Unit', principal: '100000.00', rate: '10.50', months: 12, status: 'ACTIVE', paidEmis: 2 },
    { memIdx: 100, cat: 'INTERNAL_SHG', lender: 'Pragathi SHG Internal Corpus', purpose: 'School Stationery & Xerox', principal: '18000.00', rate: '12.00', months: 6, status: 'CLOSED', paidEmis: 6 },
    { memIdx: 2, cat: 'INTERNAL_SHG', lender: 'Sneha SHG Internal Corpus', purpose: 'Embroidery Machine Purchase', principal: '15000.00', rate: '12.00', months: 12, status: 'SUBMITTED', paidEmis: 0 },
    { memIdx: 14, cat: 'STREE_NIDHI', lender: 'Stree Nidhi Credit Co-op (Demo Record)', purpose: 'Vegetable Vending Cart', principal: '20000.00', rate: '12.00', months: 12, status: 'SUBMITTED', paidEmis: 0 },
  ];

  let repSeq = 1;
  for (let idx = 0; idx < loanSpecs.length; idx++) {
    const applicationNumber = `LAPP-2026-${String(idx + 1).padStart(4, '0')}`;
    const existingApp = await prisma.loanApplication.findUnique({ where: { applicationNumber } });
    if (existingApp) continue;

    const spec = loanSpecs[idx];
    const mem = allMembers[spec.memIdx];
    const app = await prisma.loanApplication.create({
      data: {
        applicationNumber,
        shgId: mem.shgId,
        memberId: mem.id,
        lenderCategory: spec.cat,
        lenderName: spec.lender,
        purpose: spec.purpose,
        requestedPrincipal: spec.principal,
        annualInterestRate: spec.rate,
        tenureMonths: spec.months,
        groupResolutionRef: `RES-LOAN-${mem.shgId}-${idx + 1}`,
        resolutionDate: new Date(2026, 6, 12),
        status: spec.status === 'SUBMITTED' ? 'SUBMITTED' : 'DISBURSED',
        submittedByUserId: users.memberUser1Id,
      },
    });

    if (spec.status === 'SUBMITTED') continue;

    await prisma.loanApproval.create({
      data: {
        loanApplicationId: app.id,
        approverUserId: users.loanAdminId,
        decision: 'APPROVED',
        sanctionedAmount: spec.principal,
        externalSanctionRef: `EXT-SANC-DEMO-${idx + 1}`,
        remarks: 'Verified group resolution and repayment track record (Demo).',
      },
    });

    const principalPaise = decimalStringToPaise(spec.principal);
    const rateNum = Number(spec.rate);
    const monthlyPrincipalPaise = principalPaise / BigInt(spec.months);
    const totalInterestPaise = (principalPaise * BigInt(Math.round(rateNum * 100)) * BigInt(spec.months)) / (12n * 10000n);
    const monthlyInterestPaise = totalInterestPaise / BigInt(spec.months);

    const loanAcc = await prisma.loanAccount.create({
      data: {
        loanNumber: `LN-2026-${String(idx + 1).padStart(5, '0')}`,
        externalLenderRef: `DEMO-LENDER-${idx + 1}`,
        loanApplicationId: app.id,
        shgId: mem.shgId,
        memberId: mem.id,
        lenderCategory: spec.cat,
        lenderName: spec.lender,
        sanctionedPrincipal: spec.principal,
        disbursedPrincipal: spec.principal,
        annualInterestRate: spec.rate,
        tenureMonths: spec.months,
        outstandingPrincipal: spec.principal,
        outstandingInterest: paiseToDecimalString(totalInterestPaise),
        status: spec.status,
        disbursedAt: new Date(2026, 6, 20),
        closedAt: spec.status === 'CLOSED' ? new Date(2026, 11, 1) : null,
      },
    });

    await prisma.loanDisbursement.create({
      data: {
        disbursementRef: `DISB-2026-${String(idx + 1).padStart(4, '0')}`,
        loanAccountId: loanAcc.id,
        amount: spec.principal,
        mode: spec.cat === 'INTERNAL_SHG' ? 'INTERNAL_CASH' : 'BANK_TRANSFER',
        disbursementDate: new Date(2026, 6, 20),
        recordedByUserId: users.loanAdminId,
      },
    });

    const lSchedule = await prisma.loanSchedule.create({
      data: {
        loanAccountId: loanAcc.id,
        version: 1,
        totalPrincipal: spec.principal,
        totalInterest: paiseToDecimalString(totalInterestPaise),
      },
    });

    let repaidPrincipalTotal = 0n;
    let repaidInterestTotal = 0n;
    let remPrincipal = principalPaise;
    let remInterest = totalInterestPaise;

    for (let inst = 1; inst <= spec.months; inst++) {
      const pDue = inst === spec.months ? remPrincipal : monthlyPrincipalPaise;
      const iDue = inst === spec.months ? remInterest : monthlyInterestPaise;
      remPrincipal -= pDue;
      remInterest -= iDue;
      const totDue = pDue + iDue;
      const dueDate = new Date(2026, 6 + inst, 15);
      const isPaid = inst <= spec.paidEmis;
      const isOverdue = !isPaid && spec.status === 'OVERDUE' && inst === spec.paidEmis + 1;

      const emi = await prisma.emiSchedule.create({
        data: {
          loanScheduleId: lSchedule.id,
          installmentNumber: inst,
          dueDate,
          principalDue: paiseToDecimalString(pDue),
          interestDue: paiseToDecimalString(iDue),
          feeDue: '0.00',
          totalDue: paiseToDecimalString(totDue),
          principalPaid: isPaid ? paiseToDecimalString(pDue) : '0.00',
          interestPaid: isPaid ? paiseToDecimalString(iDue) : '0.00',
          status: isPaid ? 'PAID' : isOverdue ? 'OVERDUE' : 'PENDING',
          paidAt: isPaid ? dueDate : null,
        },
      });

      if (isPaid) {
        const rep = await prisma.loanRepayment.create({
          data: {
            repaymentNumber: `REP-2026-${String(repSeq).padStart(6, '0')}`,
            loanAccountId: loanAcc.id,
            totalAmount: paiseToDecimalString(totDue),
            principalAllocated: paiseToDecimalString(pDue),
            interestAllocated: paiseToDecimalString(iDue),
            feeAllocated: '0.00',
            paymentMethod: inst % 2 === 0 ? 'UPI' : 'BANK_TRANSFER',
            paymentReference: `EMI-REF-${loanAcc.id}-${inst}`,
            repaymentDate: dueDate,
            recordedByUserId: users.foUser1Id,
            remarks: `Installment #${inst} EMI payment`,
          },
        });

        await prisma.repaymentAllocation.create({
          data: {
            loanRepaymentId: rep.id,
            emiScheduleId: emi.id,
            principalAmount: paiseToDecimalString(pDue),
            interestAmount: paiseToDecimalString(iDue),
            feeAmount: '0.00',
          },
        });

        await prisma.receipt.create({
          data: {
            receiptNumber: `RCPT-EMI-${String(repSeq).padStart(6, '0')}`,
            verificationCode: crypto.createHash('sha256').update(rep.repaymentNumber).digest('hex').slice(0, 16).toUpperCase(),
            receiptType: 'LOAN_REPAYMENT',
            loanRepaymentId: rep.id,
            amount: paiseToDecimalString(totDue),
            issuedByUserId: users.foUser1Id,
          },
        });

        repaidPrincipalTotal += pDue;
        repaidInterestTotal += iDue;
        repSeq++;
      }
    }

    await prisma.loanAccount.update({
      where: { id: loanAcc.id },
      data: {
        outstandingPrincipal: paiseToDecimalString(principalPaise - repaidPrincipalTotal),
        outstandingInterest: paiseToDecimalString(totalInterestPaise - repaidInterestTotal),
        totalRepaidPrincipal: paiseToDecimalString(repaidPrincipalTotal),
        totalRepaidInterest: paiseToDecimalString(repaidInterestTotal),
      },
    });

    if (spec.status === 'CLOSED') {
      await prisma.loanClosure.create({
        data: {
          loanAccountId: loanAcc.id,
          closureNumber: `LCLS-2026-${idx + 1}`,
          closedByUserId: users.loanAdminId,
          waiverAmount: '0.00',
          remarks: 'All 6 installments paid in full.',
        },
      });
    }
  }
}
