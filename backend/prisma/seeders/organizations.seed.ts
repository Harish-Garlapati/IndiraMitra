import { OrganizationsSeedContext, SeedPrismaClient } from './seed-types';

export async function seedOrganizations(
  prisma: SeedPrismaClient,
  stateId: number,
): Promise<OrganizationsSeedContext> {
  const org = await prisma.organization.upsert({
    where: { code: 'SAKHIFED_DEMO' },
    update: {},
    create: {
      stateId,
      code: 'SAKHIFED_DEMO',
      name: 'SakhiSetu Demo Federation Network',
      nameTe: 'సఖిసేతు డెమో సమాఖ్య నెట్‌వర్క్',
      orgType: 'FEDERATION',
      description: 'Independent prototype demo federation structure for SHG governance testing.',
      isOfficial: false,
    },
  });

  const stateUnit = await prisma.organizationalUnit.upsert({
    where: { code: 'UNIT_TS_STATE' },
    update: {},
    create: {
      organizationId: org.id,
      code: 'UNIT_TS_STATE',
      name: 'Telangana State Demo Command Unit',
      unitLevel: 'STATE',
    },
  });

  await prisma.organizationalUnit.createMany({
    data: [
      { organizationId: org.id, parentUnitId: stateUnit.id, code: 'UNIT_WGL', name: 'Warangal District Demo Samakhya', unitLevel: 'DISTRICT' },
      { organizationId: org.id, parentUnitId: stateUnit.id, code: 'UNIT_NLG', name: 'Nalgonda District Demo Samakhya', unitLevel: 'DISTRICT' },
      { organizationId: org.id, parentUnitId: stateUnit.id, code: 'UNIT_KRM', name: 'Karimnagar District Demo Samakhya', unitLevel: 'DISTRICT' },
    ],
    skipDuplicates: true,
  });

  const accCash = await prisma.financialAccount.upsert({
    where: { code: '1001-CASH' },
    update: {},
    create: { code: '1001-CASH', name: 'SHG Cash in Hand (Demo)', accountType: 'ASSET' },
  });
  const accBank = await prisma.financialAccount.upsert({
    where: { code: '1002-BANK' },
    update: {},
    create: { code: '1002-BANK', name: 'SHG Linked Bank Accounts (Demo)', accountType: 'ASSET' },
  });
  const accSavingsLiab = await prisma.financialAccount.upsert({
    where: { code: '2001-SAVINGS' },
    update: {},
    create: { code: '2001-SAVINGS', name: 'Member Savings Liability (Demo)', accountType: 'LIABILITY' },
  });
  const accLoanAsset = await prisma.financialAccount.upsert({
    where: { code: '1101-LOANS' },
    update: {},
    create: { code: '1101-LOANS', name: 'Member Loan Receivable (Demo)', accountType: 'ASSET' },
  });
  const accExtLoanLiab = await prisma.financialAccount.upsert({
    where: { code: '2101-EXT-LOANS' },
    update: {},
    create: { code: '2101-EXT-LOANS', name: 'External Borrowings Payable (Demo)', accountType: 'LIABILITY' },
  });
  const accIntIncome = await prisma.financialAccount.upsert({
    where: { code: '4001-INT' },
    update: {},
    create: { code: '4001-INT', name: 'Loan Interest Income (Demo)', accountType: 'INCOME' },
  });
  const accFeeIncome = await prisma.financialAccount.upsert({
    where: { code: '4002-FEES' },
    update: {},
    create: { code: '4002-FEES', name: 'Loan Fee & Penalty Income (Demo)', accountType: 'INCOME' },
  });

  return {
    orgId: org.id,
    accCashId: accCash.id,
    accBankId: accBank.id,
    accSavingsLiabId: accSavingsLiab.id,
    accLoanAssetId: accLoanAsset.id,
    accExtLoanLiabId: accExtLoanLiab.id,
    accIntIncomeId: accIntIncome.id,
    accFeeIncomeId: accFeeIncome.id,
  };
}
