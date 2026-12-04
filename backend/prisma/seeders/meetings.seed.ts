import {
  DemoUsersSeedContext,
  SeedPrismaClient,
  SeededMemberSummary,
  SeededShgSummary,
} from './seed-types';

export async function seedMeetings(
  prisma: SeedPrismaClient,
  createdShgs: SeededShgSummary[],
  allMembers: SeededMemberSummary[],
  users: DemoUsersSeedContext,
) {
  for (let i = 0; i < 6; i++) {
    const meetingCode = `MTG-2026-${String(i + 1).padStart(4, '0')}`;
    const existing = await prisma.meeting.findUnique({ where: { meetingCode } });
    if (existing) continue;

    const shg = createdShgs[i];
    const shgMems = allMembers.filter((m) => m.shgId === shg.id);
    const isCompleted = i < 4;

    const meet = await prisma.meeting.create({
      data: {
        meetingCode,
        shgId: shg.id,
        title: isCompleted ? `Monthly Savings & Loan Review (${shg.name})` : `Upcoming December General Meeting (${shg.name})`,
        meetingType: 'REGULAR_MONTHLY',
        scheduledAt: new Date(2026, 11, 10 + i, 10, 30),
        venue: i % 2 === 0 ? 'Gram Panchayat Bhavan' : 'Community Hall',
        agenda: '1. Monthly savings collection\n2. EMI collection status\n3. New internal loan requests & scheme updates',
        status: isCompleted ? 'COMPLETED' : 'SCHEDULED',
        createdByUserId: users.memberUser1Id,
      },
    });

    if (isCompleted) {
      for (let mIdx = 0; mIdx < shgMems.length; mIdx++) {
        await prisma.meetingAttendance.create({
          data: { meetingId: meet.id, memberId: shgMems[mIdx].id, status: mIdx === 9 ? 'ABSENT' : 'PRESENT' },
        });
      }
      await prisma.meetingMinute.create({
        data: {
          meetingId: meet.id,
          summary: `9 of 10 members attended. Monthly target of ₹${shg.target} per member collected and verified in passbooks.`,
          recordedByUserId: users.memberUser1Id,
        },
      });
      const res = await prisma.meetingResolution.create({
        data: {
          meetingId: meet.id,
          resolutionNumber: `RES-${meet.meetingCode}-01`,
          subject: 'Approval of livelihood loan application & monthly savings tally',
          decisionText: 'Group unanimously resolved to forward livelihood credit requests for authorized assessment.',
        },
      });
      for (const m of shgMems.slice(0, 5)) {
        await prisma.votingRecord.create({
          data: { meetingId: meet.id, resolutionId: res.id, memberId: m.id, vote: 'FOR' },
        });
      }
      await prisma.meetingActionItem.create({
        data: {
          meetingId: meet.id,
          title: 'Submit passbook reconciliation copy at Mandal office',
          assignedTo: shgMems[2].fullName,
          dueDate: new Date(2026, 11, 20),
          status: i === 0 ? 'DONE' : 'OPEN',
        },
      });
    }
  }
}
