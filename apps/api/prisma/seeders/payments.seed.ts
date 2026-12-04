import {
  DemoUsersSeedContext,
  SeedPrismaClient,
  SeededMemberSummary,
  SeededShgSummary,
} from './seed-types';

export async function seedPayments(
  prisma: SeedPrismaClient,
  createdShgs: SeededShgSummary[],
  allMembers: SeededMemberSummary[],
  users: DemoUsersSeedContext,
) {
  const existingRun = await prisma.paymentReconciliationRun.findUnique({
    where: { runNumber: 'REC-RUN-2026-12-01' },
  });
  if (existingRun) return;

  const member1 = allMembers[0];
  const member2 = allMembers[2];

  const pay1 =
    (await prisma.payment.findUnique({ where: { paymentReference: 'UPI-SANDBOX-990011' } })) ??
    (await prisma.payment.create({
      data: {
        paymentNumber: 'PAY-2026-00001',
        shgId: createdShgs[0].id,
        memberId: member1.id,
        purposeType: 'LOAN_REPAYMENT',
        amount: '4666.66',
        paymentMethod: 'UPI',
        paymentReference: 'UPI-SANDBOX-990011',
        providerName: 'SANDBOX_UPI',
        providerReference: 'SBX-RRN-990011',
        paymentStatus: 'CONFIRMED',
        verificationStatus: 'VERIFIED',
        recordedByUserId: users.memberUser1Id,
        confirmedAt: new Date(2026, 11, 1),
      },
    }));

  const pay2 =
    (await prisma.payment.findUnique({ where: { paymentReference: 'UPI-SANDBOX-990012' } })) ??
    (await prisma.payment.create({
      data: {
        paymentNumber: 'PAY-2026-00002',
        shgId: createdShgs[0].id,
        memberId: member2.id,
        purposeType: 'SAVINGS',
        amount: '500.00',
        paymentMethod: 'UPI',
        paymentReference: 'UPI-SANDBOX-990012',
        providerName: 'SANDBOX_UPI',
        paymentStatus: 'RECORDED_PENDING_CONFIRMATION',
        verificationStatus: 'UNVERIFIED',
        recordedByUserId: users.memberUser1Id,
      },
    }));

  const existingEvt = await prisma.paymentProviderEvent.findUnique({
    where: { providerEventId: 'EVT-SBX-990011' },
  });
  if (!existingEvt) {
    await prisma.paymentProviderEvent.create({
      data: {
        paymentId: pay1.id,
        providerName: 'SANDBOX_UPI',
        providerEventId: 'EVT-SBX-990011',
        eventType: 'PAYMENT_CAPTURED',
        paymentRef: pay1.paymentReference,
        amount: '4666.66',
        payload: { mode: 'MOCK_WEBHOOK', status: 'CAPTURED', rrn: 'SBX-RRN-990011' },
        processed: true,
      },
    });
  }

  const recRun = await prisma.paymentReconciliationRun.create({
    data: {
      runNumber: 'REC-RUN-2026-12-01',
      periodStart: new Date(2026, 11, 1),
      periodEnd: new Date(2026, 11, 3),
      expectedTotal: '5166.66',
      recordedTotal: '5166.66',
      confirmedTotal: '4666.66',
      varianceAmount: '500.00',
      matchedCount: 1,
      exceptionCount: 2,
      runByUserId: users.financeAdminId,
    },
  });

  await prisma.reconciliationItem.createMany({
    data: [
      { reconciliationRunId: recRun.id, paymentId: pay1.id, expectedAmount: '4666.66', recordedAmount: '4666.66', confirmedAmount: '4666.66', difference: '0.00', status: 'MATCHED' },
      { reconciliationRunId: recRun.id, paymentId: pay2.id, expectedAmount: '500.00', recordedAmount: '500.00', confirmedAmount: '0.00', difference: '500.00', status: 'UNMATCHED' },
    ],
  });

  await prisma.reconciliationException.createMany({
    data: [
      {
        reconciliationRunId: recRun.id,
        exceptionType: 'UNCONFIRMED',
        paymentRef: pay2.paymentReference,
        expectedAmount: '500.00',
        receivedAmount: '0.00',
        status: 'OPEN',
        resolutionNotes: 'Awaiting sandbox bank/UPI confirmation callback.',
      },
      {
        reconciliationRunId: recRun.id,
        exceptionType: 'UNMATCHED_PAYMENT',
        paymentRef: 'NEFT-ORPHAN-44102',
        expectedAmount: '0.00',
        receivedAmount: '1500.00',
        status: 'OPEN',
        resolutionNotes: 'Unmatched incoming NEFT credit without SHG group code.',
      },
    ],
  });
}
