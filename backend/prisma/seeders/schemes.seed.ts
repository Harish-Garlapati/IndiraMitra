import {
  DemoUsersSeedContext,
  SeedPrismaClient,
  SeededMemberSummary,
  SeededShgSummary,
} from './seed-types';

export async function seedSchemes(
  prisma: SeedPrismaClient,
  createdShgs: SeededShgSummary[],
  allMembers: SeededMemberSummary[],
  users: DemoUsersSeedContext,
) {
  const schemeData = [
    { code: 'SCH-VLR-DEMO', name: 'Interest Subvention Support (Demo Reference)', nameTe: 'వడ్డీ రాయితీ పథకం (డెమో)', dept: 'Rural Livelihood Dept (Demo)', benefit: 'Up to 100% interest subvention on timely SHG loan repayment (subject to official eligibility)' },
    { code: 'SCH-SNL-DEMO', name: 'Stree Nidhi Livelihood Credit Linkage (Demo)', nameTe: 'స్త్రీ నిధి జీవనోపాధి రుణ సహాయం', dept: 'SHG Federation Credit (Demo)', benefit: 'Low-interest micro-enterprise capital via SHG resolution' },
    { code: 'SCH-PMFME-DEMO', name: 'Micro Food Enterprise Upgrade Support (Demo)', nameTe: 'ఆహార శుద్ధి పరిశ్రమ సహాయం', dept: 'MSME / Food Processing (Demo)', benefit: 'Seed capital & packaging equipment support up to ₹40,000' },
    { code: 'SCH-DIGI-DEMO', name: 'Digital Sakhi Bookkeeping Grant (Demo)', nameTe: 'డిజిటల్ సఖి పుస్తక నిర్వహణ సహాయం', dept: 'Digital Empowerment Cell (Demo)', benefit: 'Tablet/smartphone training & digital ledger onboarding' },
  ];

  const createdSchemes = [];
  for (const sc of schemeData) {
    const existing = await prisma.scheme.findUnique({ where: { code: sc.code } });
    if (existing) {
      createdSchemes.push(existing);
      continue;
    }

    const scheme = await prisma.scheme.create({
      data: {
        code: sc.code,
        name: sc.name,
        nameTe: sc.nameTe,
        department: sc.dept,
        description: `${sc.name} — Clearly labelled prototype catalogue entry. Eligibility requires authorized department verification.`,
        benefitSummary: sc.benefit,
        isDemoCatalogue: true,
      },
    });
    await prisma.schemeEligibilityRule.createMany({
      data: [
        { schemeId: scheme.id, ruleKey: 'MIN_SHG_AGE_MONTHS', ruleValue: '6', description: 'SHG must be active for at least 6 months' },
        { schemeId: scheme.id, ruleKey: 'REPAYMENT_DISCIPLINE', ruleValue: '95%', description: 'Consistent monthly savings and EMI discipline' },
      ],
    });
    createdSchemes.push(scheme);
  }

  const member1 = allMembers[0];
  const member2 = allMembers[2];

  const existingApp1 = await prisma.schemeApplication.findUnique({ where: { applicationNumber: 'SAPP-2026-0001' } });
  if (!existingApp1) {
    const sApp1 = await prisma.schemeApplication.create({
      data: {
        applicationNumber: 'SAPP-2026-0001',
        schemeId: createdSchemes[0].id,
        shgId: createdShgs[0].id,
        memberId: member1.id,
        status: 'APPROVED_DEMO',
        departmentVerification: 'DEMO_SIMULATED',
      },
    });
    await prisma.schemeStatusHistory.create({
      data: {
        schemeApplicationId: sApp1.id,
        fromStatus: 'SUBMITTED',
        toStatus: 'APPROVED_DEMO',
        changedByUserId: users.stateAdminId,
        remarks: 'Demo workflow approval',
      },
    });
    await prisma.benefitRecord.create({
      data: {
        schemeApplicationId: sApp1.id,
        memberId: member1.id,
        benefitType: 'INTEREST_SUBVENTION_DEMO',
        amount: '2400.00',
        disbursementRef: 'BEN-DEMO-2026-01',
        status: 'TRACKED_DEMO',
      },
    });
  }

  const existingApp2 = await prisma.schemeApplication.findUnique({ where: { applicationNumber: 'SAPP-2026-0002' } });
  if (!existingApp2) {
    await prisma.schemeApplication.create({
      data: {
        applicationNumber: 'SAPP-2026-0002',
        schemeId: createdSchemes[2].id,
        shgId: createdShgs[0].id,
        memberId: member2.id,
        status: 'UNDER_REVIEW',
        departmentVerification: 'NOT_VERIFIED_EXTERNAL',
      },
    });
  }
}
