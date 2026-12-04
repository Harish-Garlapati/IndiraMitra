import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import * as crypto from 'node:crypto';
import { ROLE_PERMISSION_MATRIX, ROLE_LABELS } from '@sakhisetu/config';
import {
  PERMISSION_CODES,
  ROLE_CODES,
  decimalStringToPaise,
  paiseToDecimalString,
  maskBankAccount,
} from '@sakhisetu/shared-types';

const prisma = new PrismaClient();

function encryptDemoField(plaintext: string): string {
  const keyHex = process.env.PII_ENCRYPTION_KEY || '0'.repeat(64);
  const key = Buffer.from(keyHex.slice(0, 64), 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function maskPhone(phone: string): string {
  return `XXXXXX${phone.slice(-4)}`;
}

async function main() {
  console.log('Starting SakhiSetu synthetic demo database seed...');

  // Guard against accidental double-seeding
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log('Database already contains seeded records. Skipping re-seed to preserve financial ledger integrity.');
    return;
  }

  const demoPasswordHash = await argon2.hash('SakhiDemo@2026!', {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  // --------------------------------------------------------------------------
  // 1. Roles & Permissions
  // --------------------------------------------------------------------------
  const permissionMap = new Map<string, number>();
  for (const code of PERMISSION_CODES) {
    const [mod] = code.split(':');
    const perm = await prisma.permission.create({
      data: { code, module: mod, description: `Permission to ${code.replace(':', ' ')}` },
    });
    permissionMap.set(code, perm.id);
  }

  const roleMap = new Map<string, number>();
  for (const code of ROLE_CODES) {
    const label = ROLE_LABELS[code];
    const role = await prisma.role.create({
      data: {
        code,
        name: label.en,
        nameTe: label.te,
        description: `${label.en} role within SakhiSetu governance hierarchy`,
      },
    });
    roleMap.set(code, role.id);

    const perms = ROLE_PERMISSION_MATRIX[code] || [];
    for (const pCode of perms) {
      const pid = permissionMap.get(pCode);
      if (pid) {
        await prisma.rolePermission.create({ data: { roleId: role.id, permissionId: pid } });
      }
    }
  }

  // --------------------------------------------------------------------------
  // 2. Geography (Telangana Demo Dataset)
  // --------------------------------------------------------------------------
  const state = await prisma.state.create({
    data: {
      code: 'TS_DEMO',
      name: 'Telangana (Demo)',
      nameTe: 'తెలంగాణ (డెమో)',
      isDemo: true,
    },
  });

  const org = await prisma.organization.create({
    data: {
      stateId: state.id,
      code: 'SAKHIFED_DEMO',
      name: 'SakhiSetu Demo Federation Network',
      nameTe: 'సఖిసేతు డెమో సమాఖ్య నెట్‌వర్క్',
      orgType: 'FEDERATION',
      description: 'Independent prototype demo federation structure for SHG governance testing.',
      isOfficial: false,
    },
  });

  const stateUnit = await prisma.organizationalUnit.create({
    data: {
      organizationId: org.id,
      code: 'UNIT_TS_STATE',
      name: 'Telangana State Demo Command Unit',
      unitLevel: 'STATE',
    },
  });

  const wglDist = await prisma.district.create({
    data: { stateId: state.id, code: 'WGL_DEMO', name: 'Warangal (Demo)', nameTe: 'వరంగల్ (డెమో)' },
  });
  const nlgDist = await prisma.district.create({
    data: { stateId: state.id, code: 'NLG_DEMO', name: 'Nalgonda (Demo)', nameTe: 'నల్గొండ (డెమో)' },
  });
  const krmDist = await prisma.district.create({
    data: { stateId: state.id, code: 'KRM_DEMO', name: 'Karimnagar (Demo)', nameTe: 'కరీంనగర్ (డెమో)' },
  });

  await prisma.organizationalUnit.createMany({
    data: [
      { organizationId: org.id, parentUnitId: stateUnit.id, code: 'UNIT_WGL', name: 'Warangal District Demo Samakhya', unitLevel: 'DISTRICT' },
      { organizationId: org.id, parentUnitId: stateUnit.id, code: 'UNIT_NLG', name: 'Nalgonda District Demo Samakhya', unitLevel: 'DISTRICT' },
      { organizationId: org.id, parentUnitId: stateUnit.id, code: 'UNIT_KRM', name: 'Karimnagar District Demo Samakhya', unitLevel: 'DISTRICT' },
    ],
  });

  // Mandals
  const mNarsampet = await prisma.mandal.create({
    data: { districtId: wglDist.id, code: 'MND_NRS', name: 'Narsampet (Demo)', nameTe: 'నర్సంపేట (డెమో)', classification: 'RURAL' },
  });
  const mHanamkonda = await prisma.mandal.create({
    data: { districtId: wglDist.id, code: 'MND_HNK', name: 'Hanamkonda Urban (Demo)', nameTe: 'హనుమకొండ అర్బన్ (డెమో)', classification: 'URBAN' },
  });
  const mMiryalaguda = await prisma.mandal.create({
    data: { districtId: nlgDist.id, code: 'MND_MRG', name: 'Miryalaguda (Demo)', nameTe: 'మిర్యాలగూడ (డెమో)', classification: 'RURAL' },
  });
  const mDevarakonda = await prisma.mandal.create({
    data: { districtId: nlgDist.id, code: 'MND_DVK', name: 'Devarakonda (Demo)', nameTe: 'దేవరకొండ (డెమో)', classification: 'RURAL' },
  });
  const mHuzurabad = await prisma.mandal.create({
    data: { districtId: krmDist.id, code: 'MND_HZB', name: 'Huzurabad (Demo)', nameTe: 'హుజురాబాద్ (డెమో)', classification: 'RURAL' },
  });

  // Panchayats & Villages & ULBs
  const pMadikonda = await prisma.panchayat.create({
    data: { mandalId: mNarsampet.id, code: 'GP_MDK', name: 'Madikonda GP (Demo)', nameTe: 'మడికొండ పంచాయతీ' },
  });
  const pKomatipally = await prisma.panchayat.create({
    data: { mandalId: mNarsampet.id, code: 'GP_KMT', name: 'Komatipally GP (Demo)', nameTe: 'కోమటిపల్లి పంచాయతీ' },
  });
  const pVemulapally = await prisma.panchayat.create({
    data: { mandalId: mMiryalaguda.id, code: 'GP_VML', name: 'Vemulapally GP (Demo)', nameTe: 'వేములపల్లి పంచాయతీ' },
  });
  const pChintapally = await prisma.panchayat.create({
    data: { mandalId: mDevarakonda.id, code: 'GP_CHT', name: 'Chintapally GP (Demo)', nameTe: 'చింతపల్లి పంచాయతీ' },
  });
  const pBornapally = await prisma.panchayat.create({
    data: { mandalId: mHuzurabad.id, code: 'GP_BRN', name: 'Bornapally GP (Demo)', nameTe: 'బోర్నపల్లి పంచాయతీ' },
  });

  const vMadikonda = await prisma.village.create({
    data: { mandalId: mNarsampet.id, panchayatId: pMadikonda.id, code: 'VLG_MDK', name: 'Madikonda (Demo)', nameTe: 'మడికొండ (డెమో)', pincode: '506142' },
  });
  const vKomatipally = await prisma.village.create({
    data: { mandalId: mNarsampet.id, panchayatId: pKomatipally.id, code: 'VLG_KMT', name: 'Komatipally (Demo)', nameTe: 'కోమటిపల్లి (డెమో)', pincode: '506132' },
  });
  const vVemulapally = await prisma.village.create({
    data: { mandalId: mMiryalaguda.id, panchayatId: pVemulapally.id, code: 'VLG_VML', name: 'Vemulapally (Demo)', nameTe: 'వేములపల్లి (డెమో)', pincode: '508217' },
  });
  const vChintapally = await prisma.village.create({
    data: { mandalId: mDevarakonda.id, panchayatId: pChintapally.id, code: 'VLG_CHT', name: 'Chintapally (Demo)', nameTe: 'చింతపల్లి (డెమో)', pincode: '508250' },
  });
  const vBornapally = await prisma.village.create({
    data: { mandalId: mHuzurabad.id, panchayatId: pBornapally.id, code: 'VLG_BRN', name: 'Bornapally (Demo)', nameTe: 'బోర్నపల్లి (డెమో)', pincode: '505468' },
  });

  const ulbWarangal = await prisma.urbanLocalBody.create({
    data: { stateId: state.id, districtId: wglDist.id, code: 'ULB_GWMC_DEMO', name: 'Greater Warangal ULB (Demo)', nameTe: 'వరంగల్ నగరపాలక (డెమో)', ulbType: 'MUNICIPAL_CORP', wardCount: 66 },
  });
  const ulbKarimnagar = await prisma.urbanLocalBody.create({
    data: { stateId: state.id, districtId: krmDist.id, code: 'ULB_KMC_DEMO', name: 'Karimnagar ULB (Demo)', nameTe: 'కరీంనగర్ నగరపాలక (డెమో)', ulbType: 'MUNICIPAL_CORP', wardCount: 50 },
  });

  // --------------------------------------------------------------------------
  // 3. 15 Demo SHGs + 150 Synthetic Members + Leadership + Bank Accounts
  // --------------------------------------------------------------------------
  const shgSeeds = [
    { code: 'SHG-TS-WGL-001', name: 'Sneha Mahila Sangham (Demo)', nameTe: 'స్నేహ మహిళా సంఘం (డెమో)', cls: 'RURAL', dist: wglDist.id, mnd: mNarsampet.id, gp: pMadikonda.id, vlg: vMadikonda.id, ulb: null, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-WGL-002', name: 'Kiranmai Mahila Sangham (Demo)', nameTe: 'కిరణ్మయి మహిళా సంఘం', cls: 'RURAL', dist: wglDist.id, mnd: mNarsampet.id, gp: pMadikonda.id, vlg: vMadikonda.id, ulb: null, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-WGL-003', name: 'Spoorthi Mahila Sangham (Demo)', nameTe: 'స్ఫూర్తి మహిళా సంఘం', cls: 'RURAL', dist: wglDist.id, mnd: mNarsampet.id, gp: pKomatipally.id, vlg: vKomatipally.id, ulb: null, target: '300.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-WGL-004', name: 'Jagruthi Mahila Sangham (Demo)', nameTe: 'జాగృతి మహిళా సంఘం', cls: 'RURAL', dist: wglDist.id, mnd: mNarsampet.id, gp: pKomatipally.id, vlg: vKomatipally.id, ulb: null, target: '300.00', status: 'VERIFIED', grade: 'B' },
    { code: 'SHG-TS-WGL-005', name: 'Udaya Jyothi Urban SHG (Demo)', nameTe: 'ఉదయ జ్యోతి అర్బన్ సంఘం', cls: 'URBAN', dist: wglDist.id, mnd: mHanamkonda.id, gp: null, vlg: null, ulb: ulbWarangal.id, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-WGL-006', name: 'Padmavathi Urban SHG (Demo)', nameTe: 'పద్మావతి అర్బన్ సంఘం', cls: 'URBAN', dist: wglDist.id, mnd: mHanamkonda.id, gp: null, vlg: null, ulb: ulbWarangal.id, target: '400.00', status: 'PENDING', grade: 'B' },
    { code: 'SHG-TS-NLG-007', name: 'Annapurna Mahila Sangham (Demo)', nameTe: 'అన్నపూర్ణ మహిళా సంఘం', cls: 'RURAL', dist: nlgDist.id, mnd: mMiryalaguda.id, gp: pVemulapally.id, vlg: vVemulapally.id, ulb: null, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-NLG-008', name: 'Vasundhara Mahila Sangham (Demo)', nameTe: 'వసుంధర మహిళా సంఘం', cls: 'RURAL', dist: nlgDist.id, mnd: mMiryalaguda.id, gp: pVemulapally.id, vlg: vVemulapally.id, ulb: null, target: '300.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-NLG-009', name: 'Chaitanya Mahila Sangham (Demo)', nameTe: 'చైతన్య మహిళా సంఘం', cls: 'RURAL', dist: nlgDist.id, mnd: mDevarakonda.id, gp: pChintapally.id, vlg: vChintapally.id, ulb: null, target: '250.00', status: 'VERIFIED', grade: 'B' },
    { code: 'SHG-TS-NLG-010', name: 'Tejaswini Mahila Sangham (Demo)', nameTe: 'తేజస్విని మహిళా సంఘం', cls: 'RURAL', dist: nlgDist.id, mnd: mDevarakonda.id, gp: pChintapally.id, vlg: vChintapally.id, ulb: null, target: '250.00', status: 'PENDING', grade: 'B' },
    { code: 'SHG-TS-KRM-011', name: 'Pragathi Mahila Sangham (Demo)', nameTe: 'ప్రగతి మహిళా సంఘం', cls: 'RURAL', dist: krmDist.id, mnd: mHuzurabad.id, gp: pBornapally.id, vlg: vBornapally.id, ulb: null, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-KRM-012', name: 'Navodaya Mahila Sangham (Demo)', nameTe: 'నవోదయ మహిళా సంఘం', cls: 'RURAL', dist: krmDist.id, mnd: mHuzurabad.id, gp: pBornapally.id, vlg: vBornapally.id, ulb: null, target: '400.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-KRM-013', name: 'Sravanthi Urban SHG (Demo)', nameTe: 'స్రవంతి అర్బన్ సంఘం', cls: 'URBAN', dist: krmDist.id, mnd: mHuzurabad.id, gp: null, vlg: null, ulb: ulbKarimnagar.id, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-WGL-014', name: 'Bharathi Mahila Sangham (Demo)', nameTe: 'భారతి మహిళా సంఘం', cls: 'RURAL', dist: wglDist.id, mnd: mNarsampet.id, gp: pMadikonda.id, vlg: vMadikonda.id, ulb: null, target: '300.00', status: 'VERIFIED', grade: 'B' },
    { code: 'SHG-TS-NLG-015', name: 'Abhaya Mahila Sangham (Demo)', nameTe: 'అభయ మహిళా సంఘం', cls: 'RURAL', dist: nlgDist.id, mnd: mMiryalaguda.id, gp: pVemulapally.id, vlg: vVemulapally.id, ulb: null, target: '500.00', status: 'VERIFIED', grade: 'A' },
  ];

  const firstNames = [
    'Lakshmi', 'Padma', 'Kavitha', 'Sujatha', 'Anitha', 'Swapna', 'Renuka', 'Sunitha', 'Madhavi', 'Vani',
    'Rajitha', 'Shobha', 'Manjula', 'Saritha', 'Lavanya', 'Pushpa', 'Nirmala', 'Swathi', 'Geetha', 'Kalyani',
  ];
  const lastNames = [
    'Boini', 'Kotha', 'Gaddam', 'Mekala', 'Vemula', 'Chinthala', 'Palle', 'Narla', 'Koduri', 'Yadav',
    'Reddy', 'Goud', 'Kurma', 'Dasari', 'Kandula',
  ];
  const teFirst = [
    'లక్ష్మి', 'పద్మ', 'కవిత', 'సుజాత', 'అనిత', 'స్వప్న', 'రేణుక', 'సునీత', 'మాధవి', 'వాణి',
    'రజిత', 'శోభ', 'మంజుల', 'సరిత', 'లావణ్య', 'పుష్ప', 'నిర్మల', 'స్వాతి', 'గీత', 'కళ్యాణి',
  ];

  const createdShgs: { id: number; groupCode: string; name: string; target: string; districtId: number; mandalId: number; villageId: number | null }[] = [];
  const allMembers: { id: number; shgId: number; fullName: string; fullNameTe: string; code: string; designation: string }[] = [];

  // Financial Chart of Accounts (Global Prototype Ledger)
  const accCash = await prisma.financialAccount.create({ data: { code: '1001-CASH', name: 'SHG Cash in Hand (Demo)', accountType: 'ASSET' } });
  const accBank = await prisma.financialAccount.create({ data: { code: '1002-BANK', name: 'SHG Linked Bank Accounts (Demo)', accountType: 'ASSET' } });
  const accSavingsLiab = await prisma.financialAccount.create({ data: { code: '2001-SAVINGS', name: 'Member Savings Liability (Demo)', accountType: 'LIABILITY' } });
  const accLoanAsset = await prisma.financialAccount.create({ data: { code: '1101-LOANS', name: 'Member Loan Receivable (Demo)', accountType: 'ASSET' } });
  const accIntIncome = await prisma.financialAccount.create({ data: { code: '4001-INT', name: 'Loan Interest Income (Demo)', accountType: 'INCOME' } });

  let memberCounter = 1;

  for (let sIdx = 0; sIdx < shgSeeds.length; sIdx++) {
    const s = shgSeeds[sIdx];
    const shg = await prisma.shg.create({
      data: {
        groupCode: s.code,
        name: s.name,
        nameTe: s.nameTe,
        classification: s.cls,
        organizationId: org.id,
        stateId: state.id,
        districtId: s.dist,
        mandalId: s.mnd,
        panchayatId: s.gp,
        villageId: s.vlg,
        ulbId: s.ulb,
        wardNumber: s.cls === 'URBAN' ? `W-${10 + sIdx}` : null,
        formationDate: new Date(2021 + (sIdx % 3), sIdx % 12, 10),
        meetingFrequency: 'MONTHLY',
        meetingDayOfMonth: 10 + (sIdx % 10),
        monthlySavingsTarget: s.target,
        verificationStatus: s.status,
        operationalStatus: 'ACTIVE',
        grade: s.grade,
        isDemo: true,
      },
    });

    createdShgs.push({
      id: shg.id,
      groupCode: shg.groupCode,
      name: shg.name,
      target: s.target,
      districtId: s.dist,
      mandalId: s.mnd,
      villageId: s.vlg,
    });

    const shgBankAccRaw = `33001000${String(1000 + sIdx).padStart(4, '0')}`;
    await prisma.bankAccount.create({
      data: {
        ownerType: 'SHG',
        shgId: shg.id,
        bankName: sIdx % 2 === 0 ? 'Telangana Grameena Bank (Demo)' : 'State Bank Demo Branch',
        branchName: `${s.name.split(' ')[0]} Demo Branch`,
        ifscCode: sIdx % 2 === 0 ? 'TGBD0001024' : 'SBID0004011',
        accountEncrypted: encryptDemoField(shgBankAccRaw),
        accountMasked: maskBankAccount(shgBankAccRaw),
        accountType: 'SHG_SAVINGS',
        isPrimary: true,
        linkageStatus: s.status === 'VERIFIED' ? 'LINKED_DEMO' : 'PENDING',
      },
    });

    // SHG Corpus savings account
    await prisma.savingsAccount.create({
      data: {
        accountNumber: `SAV-CORP-${shg.groupCode}`,
        shgId: shg.id,
        accountScope: 'SHG_CORPUS',
        currentBalance: '0.00',
        totalDeposited: '0.00',
      },
    });

    // 10 synthetic members per SHG -> 150 members total
    for (let mIdx = 0; mIdx < 10; mIdx++) {
      const fIdx = (sIdx * 3 + mIdx) % firstNames.length;
      const lIdx = (sIdx + mIdx * 2) % lastNames.length;
      const fullName = `${firstNames[fIdx]} ${lastNames[lIdx]}`;
      const fullNameTe = `${teFirst[fIdx]} ${lastNames[lIdx]}`;
      const sysCode = `MEM-TS-${String(memberCounter).padStart(5, '0')}`;
      const synthPhone = `90000${String(10000 + memberCounter).slice(-5)}`;
      const designation =
        mIdx === 0 ? 'PRESIDENT' : mIdx === 1 ? 'SECRETARY' : mIdx === 2 ? 'TREASURER' : 'MEMBER';
      const socialCats = ['BC', 'SC', 'ST', 'OC', 'MINORITY'];

      const member = await prisma.member.create({
        data: {
          systemMemberCode: sysCode,
          fullName,
          fullNameTe,
          guardianName: `S/o or W/o Demo Guardian ${memberCounter}`,
          phoneEncrypted: encryptDemoField(synthPhone),
          phoneMasked: maskPhone(synthPhone),
          dateOfBirth: new Date(1982 + (memberCounter % 18), (memberCounter * 3) % 12, 5 + (memberCounter % 20)),
          gender: 'FEMALE',
          socialCategory: socialCats[memberCounter % socialCats.length],
          occupation: mIdx % 3 === 0 ? 'Tailoring & Apparel' : mIdx % 3 === 1 ? 'Dairy & Agriculture' : 'Micro-Retail',
          householdIncomeBand: '1L-2L',
          verificationStatus: mIdx === 9 && sIdx % 4 === 0 ? 'PENDING' : 'VERIFIED',
          membershipStatus: 'ACTIVE',
          isDemo: true,
        },
      });

      await prisma.shgMembership.create({
        data: {
          shgId: shg.id,
          memberId: member.id,
          roleInGroup: designation,
          status: 'ACTIVE',
        },
      });

      if (designation !== 'MEMBER') {
        await prisma.shgLeadership.create({
          data: {
            shgId: shg.id,
            memberId: member.id,
            designation,
            startDate: new Date(2024, 0, 1),
            isCurrent: true,
            resolutionRef: `RES-LEAD-${shg.groupCode}-2024`,
          },
        });
      }

      await prisma.memberConsent.create({
        data: {
          memberId: member.id,
          consentType: 'DPDP_DATA_PROCESSING',
          policyVersion: 'v1.0-demo',
          granted: true,
          channel: 'DEMO_SEED',
        },
      });

      const memBankRaw = `62004000${String(1000 + memberCounter).padStart(4, '0')}`;
      await prisma.bankAccount.create({
        data: {
          ownerType: 'MEMBER',
          memberId: member.id,
          bankName: 'Telangana Grameena Bank (Demo)',
          branchName: 'Demo District Branch',
          ifscCode: 'TGBD0001024',
          accountEncrypted: encryptDemoField(memBankRaw),
          accountMasked: maskBankAccount(memBankRaw),
          accountType: 'SAVINGS',
          isPrimary: true,
          linkageStatus: 'VERIFIED_DEMO',
        },
      });

      await prisma.savingsAccount.create({
        data: {
          accountNumber: `SAV-${sysCode}`,
          shgId: shg.id,
          memberId: member.id,
          accountScope: 'MEMBER',
          currentBalance: '0.00',
          totalDeposited: '0.00',
        },
      });

      allMembers.push({
        id: member.id,
        shgId: shg.id,
        fullName,
        fullNameTe,
        code: sysCode,
        designation,
      });

      memberCounter++;
    }
  }

  // --------------------------------------------------------------------------
  // 4. Demo Users Across All Administrative, Field & Member Roles
  // --------------------------------------------------------------------------
  async function createDemoUser(params: {
    username: string;
    email: string;
    fullName: string;
    fullNameTe: string;
    roleCodes: string[];
    memberId?: number;
    lang?: string;
    scopes: { scopeLevel: string; stateId?: number; districtId?: number; mandalId?: number; villageId?: number; shgId?: number }[];
  }) {
    const user = await prisma.user.create({
      data: {
        username: params.username,
        email: params.email,
        fullName: params.fullName,
        fullNameTe: params.fullNameTe,
        phoneMasked: 'XXXXXX9000',
        passwordHash: demoPasswordHash,
        preferredLanguage: params.lang || 'en',
        isActive: true,
        isDemoAccount: true,
        memberId: params.memberId ?? null,
      },
    });
    for (const rc of params.roleCodes) {
      const rid = roleMap.get(rc);
      if (rid) await prisma.userRole.create({ data: { userId: user.id, roleId: rid } });
    }
    for (const sc of params.scopes) {
      await prisma.userGeographicScope.create({
        data: {
          userId: user.id,
          scopeLevel: sc.scopeLevel,
          stateId: sc.stateId ?? null,
          districtId: sc.districtId ?? null,
          mandalId: sc.mandalId ?? null,
          villageId: sc.villageId ?? null,
          shgId: sc.shgId ?? null,
        },
      });
    }
    return user;
  }

  const superAdmin = await createDemoUser({
    username: 'superadmin',
    email: 'superadmin@demo.sakhisetu.local',
    fullName: 'Aarav Rao (Demo Super Admin)',
    fullNameTe: 'ఆరవ్ రావు (సూపర్ అడ్మిన్)',
    roleCodes: ['SUPER_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: state.id }],
  });

  const stateAdmin = await createDemoUser({
    username: 'state_admin',
    email: 'state.admin@demo.sakhisetu.local',
    fullName: 'Srinivas Reddy (Demo State Admin)',
    fullNameTe: 'శ్రీనివాస్ రెడ్డి (రాష్ట్ర అడ్మిన్)',
    roleCodes: ['STATE_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: state.id }],
  });

  const distWarangal = await createDemoUser({
    username: 'dist_warangal',
    email: 'warangal.admin@demo.sakhisetu.local',
    fullName: 'Madhuri Devi (Demo Warangal Admin)',
    fullNameTe: 'మాధురి దేవి (వరంగల్ అడ్మిన్)',
    roleCodes: ['DISTRICT_ADMIN'],
    scopes: [{ scopeLevel: 'DISTRICT', stateId: state.id, districtId: wglDist.id }],
  });

  await createDemoUser({
    username: 'dist_nalgonda',
    email: 'nalgonda.admin@demo.sakhisetu.local',
    fullName: 'Ramesh Babu (Demo Nalgonda Admin)',
    fullNameTe: 'రమేష్ బాబు (నల్గొండ అడ్మిన్)',
    roleCodes: ['DISTRICT_ADMIN'],
    scopes: [{ scopeLevel: 'DISTRICT', stateId: state.id, districtId: nlgDist.id }],
  });

  await createDemoUser({
    username: 'mandal_narsampet',
    email: 'narsampet.admin@demo.sakhisetu.local',
    fullName: 'Prashanth Kumar (Demo Mandal Admin)',
    fullNameTe: 'ప్రశాంత్ కుమార్ (మండల అడ్మిన్)',
    roleCodes: ['MANDAL_ADMIN'],
    scopes: [{ scopeLevel: 'MANDAL', stateId: state.id, districtId: wglDist.id, mandalId: mNarsampet.id }],
  });

  await createDemoUser({
    username: 'village_coord',
    email: 'madikonda.coord@demo.sakhisetu.local',
    fullName: 'Swapna Goud (Demo Village Coord)',
    fullNameTe: 'స్వప్న గౌడ్ (గ్రామ సమన్వయకర్త)',
    roleCodes: ['VILLAGE_COORDINATOR'],
    scopes: [{ scopeLevel: 'VILLAGE', stateId: state.id, districtId: wglDist.id, mandalId: mNarsampet.id, villageId: vMadikonda.id }],
  });

  const financeAdmin = await createDemoUser({
    username: 'finance_admin',
    email: 'finance.admin@demo.sakhisetu.local',
    fullName: 'Deepika Sharma (Demo Finance Admin)',
    fullNameTe: 'దీపిక శర్మ (ఆర్థిక అడ్మిన్)',
    roleCodes: ['FINANCE_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: state.id }],
  });

  const loanAdmin = await createDemoUser({
    username: 'loan_admin',
    email: 'loan.admin@demo.sakhisetu.local',
    fullName: 'Harish Varma (Demo Loan Admin)',
    fullNameTe: 'హరీష్ వర్మ (రుణ అడ్మిన్)',
    roleCodes: ['LOAN_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: state.id }],
  });

  await createDemoUser({
    username: 'scheme_admin',
    email: 'scheme.admin@demo.sakhisetu.local',
    fullName: 'Priya Menon (Demo Scheme Admin)',
    fullNameTe: 'ప్రియ మీనన్ (పథకాల అడ్మిన్)',
    roleCodes: ['SCHEME_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: state.id }],
  });

  await createDemoUser({
    username: 'audit_admin',
    email: 'audit.admin@demo.sakhisetu.local',
    fullName: 'Venkatesh Rao (Demo Audit Admin)',
    fullNameTe: 'వెంకటేష్ రావు (ఆడిట్ అడ్మిన్)',
    roleCodes: ['AUDIT_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: state.id }],
  });

  const foUser1 = await createDemoUser({
    username: 'field_officer1',
    email: 'fo.warangal@demo.sakhisetu.local',
    fullName: 'Anitha Kotha (Demo Field Officer)',
    fullNameTe: 'అనిత కొత్త (ఫీల్డ్ ఆఫీసర్)',
    roleCodes: ['FIELD_OFFICER'],
    scopes: [{ scopeLevel: 'MANDAL', stateId: state.id, districtId: wglDist.id, mandalId: mNarsampet.id }],
  });

  const fo1 = await prisma.fieldOfficer.create({
    data: {
      userId: foUser1.id,
      employeeCode: 'FO-WGL-001',
      cadre: 'FIELD_OFFICER',
      districtId: wglDist.id,
      mandalId: mNarsampet.id,
    },
  });

  await prisma.fieldAssignment.createMany({
    data: [
      { fieldOfficerId: fo1.id, villageId: vMadikonda.id, shgId: createdShgs[0].id },
      { fieldOfficerId: fo1.id, villageId: vMadikonda.id, shgId: createdShgs[1].id },
      { fieldOfficerId: fo1.id, villageId: vKomatipally.id, shgId: createdShgs[2].id },
    ],
  });

  // Member portal demo accounts (linked to members in SHG 1 & SHG 2)
  const member1 = allMembers[0]; // President of SHG 1
  const member2 = allMembers[2]; // Treasurer of SHG 1
  const member3 = allMembers[14]; // Member of SHG 2

  const memberUser1 = await createDemoUser({
    username: 'member_lakshmi',
    email: 'lakshmi.member@demo.sakhisetu.local',
    fullName: member1.fullName,
    fullNameTe: member1.fullNameTe,
    roleCodes: ['SHG_PRESIDENT', 'SHG_MEMBER'],
    memberId: member1.id,
    scopes: [{ scopeLevel: 'SHG', shgId: member1.shgId }],
  });

  await createDemoUser({
    username: 'member_padma',
    email: 'padma.treasurer@demo.sakhisetu.local',
    fullName: member2.fullName,
    fullNameTe: member2.fullNameTe,
    roleCodes: ['SHG_TREASURER', 'SHG_MEMBER'],
    memberId: member2.id,
    scopes: [{ scopeLevel: 'SHG', shgId: member2.shgId }],
  });

  await createDemoUser({
    username: 'member_kavitha',
    email: 'kavitha.member@demo.sakhisetu.local',
    fullName: member3.fullName,
    fullNameTe: member3.fullNameTe,
    roleCodes: ['SHG_MEMBER'],
    memberId: member3.id,
    scopes: [{ scopeLevel: 'SHG', shgId: member3.shgId }],
  });

  // --------------------------------------------------------------------------
  // 5. Savings Schedules & 4 Months of Verified Savings Ledger Transactions
  // --------------------------------------------------------------------------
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

      // In Dec 2026 (current month), leave last 2 members pending so pending collections look realistic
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
            recordedByUserId: foUser1.id,
            verificationStatus: 'VERIFIED',
            verifiedByUserId: financeAdmin.id,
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
            issuedByUserId: foUser1.id,
          },
        });

        // Journal entry for first 2 SHGs and current month to keep seed crisp & fast
        if (shg.id <= 3 || mIdx === 3) {
          const je = await prisma.journalEntry.create({
            data: {
              entryNumber: `JE-2026-${String(jeSeq++).padStart(6, '0')}`,
              referenceType: 'SAVINGS_TRANSACTION',
              referenceId: savTx.id,
              entryDate: new Date(yr, mo - 1, 10),
              narration: `Savings deposit ${mem.code} (${ym})`,
              postedByUserId: financeAdmin.id,
            },
          });
          await prisma.journalEntryLine.createMany({
            data: [
              { journalEntryId: je.id, financialAccountId: method === 'CASH' ? accCash.id : accBank.id, debit: shg.target, credit: '0.00', memo: 'Cash/Bank receipt' },
              { journalEntryId: je.id, financialAccountId: accSavingsLiab.id, debit: '0.00', credit: shg.target, memo: 'Member savings liability' },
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

  // --------------------------------------------------------------------------
  // 6. Loan Applications, Disbursements, EMI Schedules, Repayments
  // --------------------------------------------------------------------------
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
    const spec = loanSpecs[idx];
    const mem = allMembers[spec.memIdx];
    const app = await prisma.loanApplication.create({
      data: {
        applicationNumber: `LAPP-2026-${String(idx + 1).padStart(4, '0')}`,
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
        submittedByUserId: memberUser1.id,
      },
    });

    if (spec.status === 'SUBMITTED') continue;

    await prisma.loanApproval.create({
      data: {
        loanApplicationId: app.id,
        approverUserId: loanAdmin.id,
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
        recordedByUserId: loanAdmin.id,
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
            recordedByUserId: foUser1.id,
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
            issuedByUserId: foUser1.id,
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
          closedByUserId: loanAdmin.id,
          waiverAmount: '0.00',
          remarks: 'All 6 installments paid in full.',
        },
      });
    }
  }

  // --------------------------------------------------------------------------
  // 7. Payments & Reconciliation Run + Exceptions
  // --------------------------------------------------------------------------
  const pay1 = await prisma.payment.create({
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
      recordedByUserId: memberUser1.id,
      confirmedAt: new Date(2026, 11, 1),
    },
  });

  const pay2 = await prisma.payment.create({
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
      recordedByUserId: memberUser1.id,
    },
  });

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
      runByUserId: financeAdmin.id,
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

  // --------------------------------------------------------------------------
  // 8. Meetings, Minutes, Resolutions & Voting
  // --------------------------------------------------------------------------
  for (let i = 0; i < 6; i++) {
    const shg = createdShgs[i];
    const shgMems = allMembers.filter((m) => m.shgId === shg.id);
    const isCompleted = i < 4;
    const meet = await prisma.meeting.create({
      data: {
        meetingCode: `MTG-2026-${String(i + 1).padStart(4, '0')}`,
        shgId: shg.id,
        title: isCompleted ? `Monthly Savings & Loan Review (${shg.name})` : `Upcoming December General Meeting (${shg.name})`,
        meetingType: 'REGULAR_MONTHLY',
        scheduledAt: new Date(2026, 11, 10 + i, 10, 30),
        venue: i % 2 === 0 ? 'Gram Panchayat Bhavan' : 'Community Hall',
        agenda: '1. Monthly savings collection\n2. EMI collection status\n3. New internal loan requests & scheme updates',
        status: isCompleted ? 'COMPLETED' : 'SCHEDULED',
        createdByUserId: memberUser1.id,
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
          recordedByUserId: memberUser1.id,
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

  // --------------------------------------------------------------------------
  // 9. Schemes, Applications & Benefits (Demo Catalogue)
  // --------------------------------------------------------------------------
  const schemeData = [
    { code: 'SCH-VLR-DEMO', name: 'Interest Subvention Support (Demo Reference)', nameTe: 'వడ్డీ రాయితీ పథకం (డెమో)', dept: 'Rural Livelihood Dept (Demo)', benefit: 'Up to 100% interest subvention on timely SHG loan repayment (subject to official eligibility)' },
    { code: 'SCH-SNL-DEMO', name: 'Stree Nidhi Livelihood Credit Linkage (Demo)', nameTe: 'స్త్రీ నిధి జీవనోపాధి రుణ సహాయం', dept: 'SHG Federation Credit (Demo)', benefit: 'Low-interest micro-enterprise capital via SHG resolution' },
    { code: 'SCH-PMFME-DEMO', name: 'Micro Food Enterprise Upgrade Support (Demo)', nameTe: 'ఆహార శుద్ధి పరిశ్రమ సహాయం', dept: 'MSME / Food Processing (Demo)', benefit: 'Seed capital & packaging equipment support up to ₹40,000' },
    { code: 'SCH-DIGI-DEMO', name: 'Digital Sakhi Bookkeeping Grant (Demo)', nameTe: 'డిజిటల్ సఖి పుస్తక నిర్వహణ సహాయం', dept: 'Digital Empowerment Cell (Demo)', benefit: 'Tablet/smartphone training & digital ledger onboarding' },
  ];

  const createdSchemes = [];
  for (const sc of schemeData) {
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
    data: { schemeApplicationId: sApp1.id, fromStatus: 'SUBMITTED', toStatus: 'APPROVED_DEMO', changedByUserId: stateAdmin.id, remarks: 'Demo workflow approval' },
  });
  await prisma.benefitRecord.create({
    data: { schemeApplicationId: sApp1.id, memberId: member1.id, benefitType: 'INTEREST_SUBVENTION_DEMO', amount: '2400.00', disbursementRef: 'BEN-DEMO-2026-01', status: 'TRACKED_DEMO' },
  });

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

  // --------------------------------------------------------------------------
  // 10. SHG Businesses, Products, Orders, Sales, Expenses
  // --------------------------------------------------------------------------
  const catSpices = await prisma.productCategory.create({ data: { code: 'SPICES', name: 'Turmeric & Spices', nameTe: 'పసుపు & మసాలాలు' } });
  const catTextiles = await prisma.productCategory.create({ data: { code: 'HANDLOOM', name: 'Handloom & Jute Crafts', nameTe: 'చేనేత & జూట్ వస్తువులు' } });
  const catMillets = await prisma.productCategory.create({ data: { code: 'MILLETS', name: 'Millets & Organic Foods', nameTe: 'చిరుధాన్యాలు' } });

  const biz1 = await prisma.businessProfile.create({
    data: {
      shgId: createdShgs[0].id,
      businessName: 'Sneha Turmeric & Spice Collective (Demo)',
      sector: 'Food Processing',
      description: 'Women-led turmeric grinding, organic chilli powder, and millet snacks enterprise.',
    },
  });
  const biz2 = await prisma.businessProfile.create({
    data: {
      shgId: createdShgs[4].id,
      businessName: 'Udaya Jyothi Jute & Tailoring Unit (Demo)',
      sector: 'Textiles & Crafts',
      description: 'Eco-friendly conference tote bags and school uniform stitching enterprise.',
    },
  });

  const prod1 = await prisma.product.create({
    data: { businessProfileId: biz1.id, categoryId: catSpices.id, sku: 'SKU-TURM-500G', name: 'Organic Turmeric Powder (500g)', nameTe: 'సేంద్రీయ పసుపు పొడి', unit: 'Pack', unitPrice: '160.00', stockQuantity: 120 },
  });
  const prod2 = await prisma.product.create({
    data: { businessProfileId: biz1.id, categoryId: catMillets.id, sku: 'SKU-RAGI-1KG', name: 'Sprouted Ragi Flour (1kg)', nameTe: 'రాగి పిండి', unit: 'Pack', unitPrice: '110.00', stockQuantity: 85 },
  });
  const prod3 = await prisma.product.create({
    data: { businessProfileId: biz2.id, categoryId: catTextiles.id, sku: 'SKU-JUTE-BAG', name: 'Handcrafted Jute Office Tote', nameTe: 'జూట్ బ్యాగ్', unit: 'Piece', unitPrice: '240.00', stockQuantity: 60 },
  });

  const ord1 = await prisma.order.create({
    data: { orderNumber: 'ORD-2026-0001', businessProfileId: biz1.id, buyerName: 'Warangal Cooperative Mart (Demo)', totalAmount: '4800.00', status: 'DELIVERED' },
  });
  await prisma.orderItem.create({
    data: { orderId: ord1.id, productId: prod1.id, quantity: 30, unitPrice: '160.00', lineTotal: '4800.00' },
  });
  await prisma.sale.create({
    data: { businessProfileId: biz1.id, orderId: ord1.id, saleRef: 'SALE-2026-0001', amount: '4800.00' },
  });
  await prisma.businessExpense.createMany({
    data: [
      { businessProfileId: biz1.id, category: 'RAW_MATERIAL', amount: '2100.00', description: 'Raw turmeric fingers & packaging pouches' },
      { businessProfileId: biz2.id, category: 'UTILITIES', amount: '650.00', description: 'Sewing workshop electricity & maintenance' },
    ],
  });

  // --------------------------------------------------------------------------
  // 11. Training Courses, Enrollments & Certificates
  // --------------------------------------------------------------------------
  const crs1 = await prisma.trainingCourse.create({
    data: { code: 'TRN-FIN-101', title: 'SHG Bookkeeping & Digital Ledger Essentials', titleTe: 'డిజిటల్ ఖాతాల నిర్వహణ శిక్షణ', category: 'FINANCIAL_LITERACY', durationHours: 6, description: 'Covers monthly savings registers, EMI principal/interest split, and receipt generation.' },
  });
  const crs2 = await prisma.trainingCourse.create({
    data: { code: 'TRN-ENT-102', title: 'Micro-Enterprise Pricing & Quality Packaging', titleTe: 'వ్యాపార ధర నిర్ణయం & ప్యాకేజింగ్', category: 'ENTREPRENEURSHIP', durationHours: 8, description: 'Costing, FSSAI compliance basics, and local marketplace sales.' },
  });

  await prisma.trainingSession.create({
    data: { courseId: crs1.id, batchCode: 'BATCH-WGL-DEC26', trainerName: 'Anitha Kotha (CRP)', venue: 'Narsampet Mandal Training Hall', sessionDate: new Date(2026, 11, 14, 10, 0) },
  });

  const enr1 = await prisma.trainingEnrollment.create({
    data: { courseId: crs1.id, memberId: member1.id, progressPercent: 100, status: 'COMPLETED' },
  });
  await prisma.trainingAssessment.create({ data: { enrollmentId: enr1.id, score: 92, passed: true } });
  await prisma.certificate.create({ data: { certificateNumber: 'CERT-SS-2026-0001', enrollmentId: enr1.id, memberId: member1.id } });
  await prisma.trainingEnrollment.create({
    data: { courseId: crs2.id, memberId: member1.id, progressPercent: 50, status: 'IN_PROGRESS' },
  });

  // --------------------------------------------------------------------------
  // 12. Field Visits, Inspections, Tasks & Offline Sync / Conflict Demo
  // --------------------------------------------------------------------------
  await prisma.fieldVisit.createMany({
    data: [
      { fieldOfficerId: fo1.id, shgId: createdShgs[0].id, visitDate: new Date(2026, 11, 2), purpose: 'Monthly passbook audit & member verification', status: 'COMPLETED', completedAt: new Date(2026, 11, 2), checklist: { cashBookVerified: true, passbooksUpdated: true, quorumMet: true } },
      { fieldOfficerId: fo1.id, shgId: createdShgs[1].id, visitDate: new Date(2026, 11, 6), purpose: 'Overdue EMI follow-up & meeting attendance', status: 'PLANNED', checklist: { cashBookVerified: false, passbooksUpdated: false, quorumMet: false } },
    ],
  });

  await prisma.inspectionRecord.create({
    data: { fieldOfficerId: fo1.id, shgId: createdShgs[0].id, score: 94, findings: 'All registers reconciled; 100% savings discipline.', riskLevel: 'LOW' },
  });

  await prisma.fieldTask.createMany({
    data: [
      { fieldOfficerId: fo1.id, title: 'Verify 2 pending December savings collections in Madikonda', dueDate: new Date(2026, 11, 8), priority: 'HIGH', status: 'PENDING' },
      { fieldOfficerId: fo1.id, title: 'Collect bank linkage resolution copy from Padmavathi SHG', dueDate: new Date(2026, 11, 12), priority: 'MEDIUM', status: 'PENDING' },
    ],
  });

  const conflictEv = await prisma.offlineSyncEvent.create({
    data: {
      clientEventUuid: crypto.randomUUID(),
      fieldOfficerId: fo1.id,
      deviceId: 'ANDROID-PWA-FO01',
      eventType: 'SAVINGS_COLLECTION',
      clientCreatedAt: new Date(2026, 11, 2, 14, 20),
      payload: { shgId: createdShgs[0].id, memberId: member1.id, amount: '500.00', transactionReference: 'REF-202612-1-1' },
      syncStatus: 'CONFLICT',
    },
  });
  await prisma.syncConflict.create({
    data: {
      offlineSyncEventId: conflictEv.id,
      conflictReason: 'Duplicate transaction reference REF-202612-1-1 already posted online.',
      serverSnapshot: { existingTx: 'SAVTX-2026-000004', amount: '500.00' },
      resolutionStatus: 'OPEN',
    },
  });

  // --------------------------------------------------------------------------
  // 13. Grievances, Notifications, Approvals, Audit Logs, Integrations
  // --------------------------------------------------------------------------
  const grv1 = await prisma.grievance.create({
    data: {
      ticketNumber: 'GRV-2026-0001',
      shgId: createdShgs[0].id,
      memberId: member1.id,
      category: 'SCHEME_ELIGIBILITY',
      priority: 'HIGH',
      subject: 'Pending interest subvention batch reflection',
      description: 'Requested clarification on October interest subvention credit timeline.',
      status: 'IN_PROGRESS',
      submittedByUserId: memberUser1.id,
    },
  });
  await prisma.grievanceAssignment.create({ data: { grievanceId: grv1.id, assignedToUserId: distWarangal.id, assignedByUserId: stateAdmin.id } });
  await prisma.grievanceStatusHistory.create({ data: { grievanceId: grv1.id, fromStatus: 'OPEN', toStatus: 'IN_PROGRESS', changedByUserId: distWarangal.id, remarks: 'Assigned to District Scheme Desk for verification.' } });

  await prisma.grievance.create({
    data: {
      ticketNumber: 'GRV-2026-0002',
      shgId: createdShgs[1].id,
      memberId: member3.id,
      category: 'EMI_DISPUTE',
      priority: 'MEDIUM',
      subject: 'UPI repayment reference confirmation delay',
      description: 'Submitted UPI RRN 990012 at field center; awaiting reconciliation confirmation.',
      status: 'OPEN',
      submittedByUserId: memberUser1.id,
    },
  });

  await prisma.notification.createMany({
    data: [
      { userId: memberUser1.id, category: 'EMI_REMINDER', title: 'Upcoming EMI Due on 15 Dec', titleTe: 'డిసెంబర్ 15న EMI చెల్లింపు గడువు', message: 'Your Stree Nidhi (Demo) installment #5 of ₹4,666.66 is due on 15 Dec 2026.', messageTe: 'మీ స్త్రీ నిధి (డెమో) 5వ వాయిదా ₹4,666.66 డిసెంబర్ 15న చెల్లించాలి.' },
      { userId: memberUser1.id, category: 'MEETING', title: 'Monthly SHG Meeting Scheduled', titleTe: 'నెలవారీ సంఘం సమావేశం', message: 'Sneha Mahila Sangham (Demo) regular meeting at Gram Panchayat Bhavan on 10 Dec 2026.', messageTe: 'స్నేహ మహిళా సంఘం సమావేశం డిసెంబర్ 10న గ్రామ పంచాయతీ భవనంలో జరుగుతుంది.' },
      { userId: superAdmin.id, category: 'GRIEVANCE', title: '2 Reconciliation Exceptions Open', titleTe: '2 రీకన్సిలియేషన్ సమస్యలు పెండింగ్‌లో ఉన్నాయి', message: 'December reconciliation run flagged 2 items requiring Finance Admin review.', messageTe: 'డిసెంబర్ రీకన్సిలియేషన్‌లో 2 అంశాలు సమీక్ష కోసం ఉన్నాయి.' },
    ],
  });

  const wfShg = await prisma.approvalWorkflow.create({
    data: { code: 'WF_SHG_VERIFY', name: 'SHG Verification Maker-Checker', entityType: 'SHG', requireMakerChecker: true, minApprovals: 1 },
  });
  await prisma.approvalWorkflow.create({
    data: { code: 'WF_FIN_ADJ', name: 'Financial Reversal / Adjustment Maker-Checker', entityType: 'SAVINGS_ADJUSTMENT', requireMakerChecker: true, minApprovals: 1 },
  });
  await prisma.approvalWorkflow.create({
    data: { code: 'WF_LOAN_SANCTION', name: 'Loan Application Authorization', entityType: 'LOAN_APPLICATION', requireMakerChecker: true, minApprovals: 1 },
  });

  await prisma.approvalRequest.create({
    data: {
      workflowId: wfShg.id,
      entityType: 'SHG',
      entityId: createdShgs[5].id,
      makerUserId: foUser1.id,
      payloadSnapshot: { groupCode: createdShgs[5].groupCode, name: createdShgs[5].name },
      status: 'PENDING',
    },
  });

  const integrations = [
    { code: 'SERP', name: 'SERP Telangana Portal Adapter', notes: 'Mock adapter only. No official government API credentials configured.' },
    { code: 'MEPMA', name: 'MEPMA Urban SHG Adapter', notes: 'Mock adapter only. Requires authorized integration credentials.' },
    { code: 'LOKOS', name: 'LokOS National SHG Sync Adapter', notes: 'Mock adapter only. Designed for non-invasive data reconciliation.' },
    { code: 'STREE_NIDHI', name: 'Stree Nidhi Credit Federation Adapter', notes: 'Mock adapter for loan schedule/repayment reference sync.' },
    { code: 'BANK_NEFT', name: 'Partner Bank Statement / NEFT Adapter', notes: 'Mock adapter for bank linkage reconciliation.' },
    { code: 'UPI_GATEWAY', name: 'UPI Payment Webhook Adapter', notes: 'Sandbox webhook simulation only — no live payment settlement.' },
    { code: 'SMS_GW', name: 'SMS Notification Gateway Adapter', notes: 'Configurable mock adapter logging alerts locally.' },
    { code: 'WHATSAPP_GW', name: 'WhatsApp Business Alert Adapter', notes: 'Configurable mock adapter logging alerts locally.' },
  ];

  for (const integ of integrations) {
    const cfg = await prisma.integrationConfig.create({
      data: {
        providerCode: integ.code,
        providerName: integ.name,
        adapterMode: 'MOCK_SANDBOX',
        isEnabled: false,
        connectionStatus: 'SANDBOX_READY',
        lastSyncAt: new Date(2026, 11, 3, 9, 0),
        notes: integ.notes,
      },
    });
    const job = await prisma.integrationSyncJob.create({
      data: {
        integrationConfigId: cfg.id,
        jobCode: `JOB-${integ.code}-DEMO-01`,
        direction: 'PULL',
        recordsProcessed: 15,
        recordsFailed: 0,
        status: 'COMPLETED',
        completedAt: new Date(2026, 11, 3, 9, 1),
      },
    });
    await prisma.integrationSyncLog.create({
      data: { jobId: job.id, level: 'INFO', message: `Executed sandbox dry-run sync for ${integ.name} (0 live API calls).` },
    });
  }

  await prisma.systemSetting.createMany({
    data: [
      { settingKey: 'platform.disclaimer', settingValue: 'Independent Implementation Prototype — Not an official Telangana Government / LokOS / SERP / MEPMA system.', category: 'GOVERNANCE', isPublic: true },
      { settingKey: 'financial.currency', settingValue: 'INR', category: 'FINANCIAL', isPublic: true },
      { settingKey: 'security.maker_checker_enforced', settingValue: 'true', category: 'SECURITY', isPublic: false },
    ],
  });

  await prisma.auditLog.create({
    data: {
      actorUserId: superAdmin.id,
      actorUsername: 'system_seed',
      action: 'DEMO_DATASET_INITIALIZED',
      entityType: 'SYSTEM',
      entityId: 'sakhi_setu',
      newValues: { shgs: createdShgs.length, members: allMembers.length, isDemo: true },
      reason: 'Initial synthetic Telangana demo dataset seed',
      requestId: 'SEED-INIT-001',
    },
  });

  console.log(`Seed complete: ${createdShgs.length} SHGs, ${allMembers.length} members, 13 demo user accounts.`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
