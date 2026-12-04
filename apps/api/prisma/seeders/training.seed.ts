import { SeedPrismaClient, SeededMemberSummary } from './seed-types';

export async function seedTraining(prisma: SeedPrismaClient, allMembers: SeededMemberSummary[]) {
  const crs1 = await prisma.trainingCourse.upsert({
    where: { code: 'TRN-FIN-101' },
    update: {},
    create: {
      code: 'TRN-FIN-101',
      title: 'SHG Bookkeeping & Digital Ledger Essentials',
      titleTe: 'డిజిటల్ ఖాతాల నిర్వహణ శిక్షణ',
      category: 'FINANCIAL_LITERACY',
      durationHours: 6,
      description: 'Covers monthly savings registers, EMI principal/interest split, and receipt generation.',
    },
  });
  const crs2 = await prisma.trainingCourse.upsert({
    where: { code: 'TRN-ENT-102' },
    update: {},
    create: {
      code: 'TRN-ENT-102',
      title: 'Micro-Enterprise Pricing & Quality Packaging',
      titleTe: 'వ్యాపార ధర నిర్ణయం & ప్యాకేజింగ్',
      category: 'ENTREPRENEURSHIP',
      durationHours: 8,
      description: 'Costing, FSSAI compliance basics, and local marketplace sales.',
    },
  });

  await prisma.trainingSession.upsert({
    where: { batchCode: 'BATCH-WGL-DEC26' },
    update: {},
    create: {
      courseId: crs1.id,
      batchCode: 'BATCH-WGL-DEC26',
      trainerName: 'Anitha Kotha (CRP)',
      venue: 'Narsampet Mandal Training Hall',
      sessionDate: new Date(2026, 11, 14, 10, 0),
    },
  });

  const member1 = allMembers[0];

  const existingEnr1 = await prisma.trainingEnrollment.findUnique({
    where: { courseId_memberId: { courseId: crs1.id, memberId: member1.id } },
  });
  if (!existingEnr1) {
    const enr1 = await prisma.trainingEnrollment.create({
      data: { courseId: crs1.id, memberId: member1.id, progressPercent: 100, status: 'COMPLETED' },
    });
    await prisma.trainingAssessment.create({ data: { enrollmentId: enr1.id, score: 92, passed: true } });
    await prisma.certificate.create({
      data: { certificateNumber: 'CERT-SS-2026-0001', enrollmentId: enr1.id, memberId: member1.id },
    });
  }

  await prisma.trainingEnrollment.upsert({
    where: { courseId_memberId: { courseId: crs2.id, memberId: member1.id } },
    update: {},
    create: { courseId: crs2.id, memberId: member1.id, progressPercent: 50, status: 'IN_PROGRESS' },
  });
}
