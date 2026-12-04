import * as crypto from 'node:crypto';
import { decimalStringToPaise, paiseToDecimalString } from '../../contracts/shared-types';
import {
  DemoUsersSeedContext,
  OrganizationsSeedContext,
  SeedPrismaClient,
  SeededMemberSummary,
  SeededShgSummary,
} from './seed-types';

export async function seedSavings(
  prisma: SeedPrismaClient,
  createdShgs: SeededShgSummary[],
  allMembers: SeededMemberSummary[],
  users: DemoUsersSeedContext,
  org: OrganizationsSeedContext,
) {
  const existingSchedules = await prisma.savingsSchedule.count();
  if (existingSchedules > 0) return;

  const months = ['2026-09', '2026-10', '2026-11', '2026-12'];
  let txSeq = 1;
  let jeSeq = 1;

  for (const shg of createdShgs) {
    const shgMembers = allMembers.filter((m) => m.shgId === shg.id);
    const corpusAcc = await prisma.savingsAccount.findFirstOrThrow({
      where: { shgId: shg.id, accountScope: 'SHG_CORPUS' },
    });

    let corpusPaise = 0n;

    for (let mIdx = 0; mIdx < months.length; mIdx++) {
      const ym = months[mIdx];
      const [yr, mo] = ym.split('-').map(Number);
      const dueDate = new Date(yr, mo - 1, 10);
      const targetPaise = decimalStringToPaise(shg.target);
      const expectedPaise = targetPaise * BigInt(shgMembers.length);
      let monthCollected = 0n;

      const collectCount = mIdx === 3 ? shgMembers.length - 2 : shgMembers.length;

      for (let i = 0; i < collectCount; i++) {
        const mem = shgMembers[i];
        const memAcc = await prisma.savingsAccount.findFirstOrThrow({
          where: { shgId: shg.id, memberId: mem.id, accountScope: 'MEMBER' },
        });
        const prevMemBal = decimalStringToPaise(memAcc.currentBalance.toString());
        const newMemBal = prevMemBal + targetPaise;
        const txNum = `SAVTX-2026-${String(txSeq).padStart(6, '0')}`;
        const txRef = `REF-${ym.replace('-', '')}-${shg.id}-${mem.id}`;
        const method = i % 3 === 0 ? 'UPI' : i % 3 === 1 ? 'CASH' : 'BANK_TRANSFER';

        const savTx = await prisma.savingsTransaction.create({
          data: {
            transactionNumber: txNum,
            savingsAccountId: memAcc.id,
            shgId: shg.id,
            memberId: mem.id,
            transactionType: 'DEPOSIT',
            amount: shg.target,
            balanceAfter: paiseToDecimalString(newMemBal),
            paymentMethod: method,
            transactionReference: txRef,
            transactionDate: new Date(yr, mo - 1, 10 + (i % 5)),
            recordedByUserId: users.foUser1Id,
            verificationStatus: 'VERIFIED',
            verifiedByUserId: users.financeAdminId,
            verifiedAt: new Date(yr, mo - 1, 15),
            auditReference: `AUD-SAV-${txSeq}`,
            remarks: `Monthly savings contribution (${ym})`,
          },
        });

        await prisma.savingsAccount.update({
          where: { id: memAcc.id },
          data: {
            currentBalance: paiseToDecimalString(newMemBal),
            totalDeposited: paiseToDecimalString(newMemBal),
            version: { increment: 1 },
          },
        });

        await prisma.receipt.create({
          data: {
            receiptNumber: `RCPT-SAV-${String(txSeq).padStart(6, '0')}`,
            verificationCode: crypto.createHash('sha256').update(txNum).digest('hex').slice(0, 16).toUpperCase(),
            receiptType: 'SAVINGS',
            savingsTransactionId: savTx.id,
            amount: shg.target,
            issuedByUserId: users.foUser1Id,
          },
        });

        if (shg.id <= 3 || mIdx === 3) {
          const je = await prisma.journalEntry.create({
            data: {
              entryNumber: `JE-2026-${String(jeSeq++).padStart(6, '0')}`,
              referenceType: 'SAVINGS_TRANSACTION',
              referenceId: savTx.id,
              entryDate: new Date(yr, mo - 1, 10),
              narration: `Savings deposit ${mem.code} (${ym})`,
              postedByUserId: users.financeAdminId,
            },
          });
          await prisma.journalEntryLine.createMany({
            data: [
              {
                journalEntryId: je.id,
                financialAccountId: method === 'CASH' ? org.accCashId : org.accBankId,
                debit: shg.target,
                credit: '0.00',
                memo: 'Cash/Bank receipt',
              },
              {
                journalEntryId: je.id,
                financialAccountId: org.accSavingsLiabId,
                debit: '0.00',
                credit: shg.target,
                memo: 'Member savings liability',
              },
            ],
          });
        }

        monthCollected += targetPaise;
        corpusPaise += targetPaise;
        txSeq++;
      }

      await prisma.savingsSchedule.create({
        data: {
          shgId: shg.id,
          periodMonth: ym,
          dueDate,
          targetPerMember: shg.target,
          expectedTotal: paiseToDecimalString(expectedPaise),
          collectedTotal: paiseToDecimalString(monthCollected),
          status: monthCollected >= expectedPaise ? 'COMPLETED' : 'PARTIAL',
        },
      });
    }

    await prisma.savingsAccount.update({
      where: { id: corpusAcc.id },
      data: {
        currentBalance: paiseToDecimalString(corpusPaise),
        totalDeposited: paiseToDecimalString(corpusPaise),
        version: { increment: 1 },
      },
    });
  }
}
