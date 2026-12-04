import * as argon2 from 'argon2';
import { maskBankAccount } from '../../contracts/shared-types';
import {
  DemoUsersSeedContext,
  GeographySeedContext,
  SeedPrismaClient,
  SeededMemberSummary,
  SeededShgSummary,
  encryptDemoField,
  maskPhone,
} from './seed-types';

const FIRST_NAMES = [
  'Lakshmi', 'Padma', 'Kavitha', 'Sujatha', 'Anitha', 'Swapna', 'Renuka', 'Sunitha', 'Madhavi', 'Vani',
  'Rajitha', 'Shobha', 'Manjula', 'Saritha', 'Lavanya', 'Pushpa', 'Nirmala', 'Swathi', 'Geetha', 'Kalyani',
];

const LAST_NAMES = [
  'Boini', 'Kotha', 'Gaddam', 'Mekala', 'Vemula', 'Chinthala', 'Palle', 'Narla', 'Koduri', 'Yadav',
  'Reddy', 'Goud', 'Kurma', 'Dasari', 'Kandula',
];

const TE_FIRST = [
  'లక్ష్మి', 'పద్మ', 'కవిత', 'సుజాత', 'అనిత', 'స్వప్న', 'రేణుక', 'సునీత', 'మాధవి', 'వాణి',
  'రజిత', 'శోభ', 'మంజుల', 'సరిత', 'లావణ్య', 'పుష్ప', 'నిర్మల', 'స్వాతి', 'గీత', 'కళ్యాణి',
];

export async function seedShgsMembersAndUsers(
  prisma: SeedPrismaClient,
  geo: GeographySeedContext,
  orgId: number,
  roleMap: Map<string, number>,
): Promise<{
  createdShgs: SeededShgSummary[];
  allMembers: SeededMemberSummary[];
  users: DemoUsersSeedContext;
}> {
  const shgSeeds = [
    { code: 'SHG-TS-WGL-001', name: 'Sneha Mahila Sangham (Demo)', nameTe: 'స్నేహ మహిళా సంఘం (డెమో)', cls: 'RURAL', dist: geo.wglDistId, mnd: geo.mNarsampetId, gp: geo.pMadikondaId, vlg: geo.vMadikondaId, ulb: null, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-WGL-002', name: 'Kiranmai Mahila Sangham (Demo)', nameTe: 'కిరణ్మయి మహిళా సంఘం', cls: 'RURAL', dist: geo.wglDistId, mnd: geo.mNarsampetId, gp: geo.pMadikondaId, vlg: geo.vMadikondaId, ulb: null, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-WGL-003', name: 'Spoorthi Mahila Sangham (Demo)', nameTe: 'స్ఫూర్తి మహిళా సంఘం', cls: 'RURAL', dist: geo.wglDistId, mnd: geo.mNarsampetId, gp: geo.pKomatipallyId, vlg: geo.vKomatipallyId, ulb: null, target: '300.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-WGL-004', name: 'Jagruthi Mahila Sangham (Demo)', nameTe: 'జాగృతి మహిళా సంఘం', cls: 'RURAL', dist: geo.wglDistId, mnd: geo.mNarsampetId, gp: geo.pKomatipallyId, vlg: geo.vKomatipallyId, ulb: null, target: '300.00', status: 'VERIFIED', grade: 'B' },
    { code: 'SHG-TS-WGL-005', name: 'Udaya Jyothi Urban SHG (Demo)', nameTe: 'ఉదయ జ్యోతి అర్బన్ సంఘం', cls: 'URBAN', dist: geo.wglDistId, mnd: geo.mHanamkondaId, gp: null, vlg: null, ulb: geo.ulbWarangalId, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-WGL-006', name: 'Padmavathi Urban SHG (Demo)', nameTe: 'పద్మావతి అర్బన్ సంఘం', cls: 'URBAN', dist: geo.wglDistId, mnd: geo.mHanamkondaId, gp: null, vlg: null, ulb: geo.ulbWarangalId, target: '400.00', status: 'PENDING', grade: 'B' },
    { code: 'SHG-TS-NLG-007', name: 'Annapurna Mahila Sangham (Demo)', nameTe: 'అన్నపూర్ణ మహిళా సంఘం', cls: 'RURAL', dist: geo.nlgDistId, mnd: geo.mMiryalagudaId, gp: geo.pVemulapallyId, vlg: geo.vVemulapallyId, ulb: null, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-NLG-008', name: 'Vasundhara Mahila Sangham (Demo)', nameTe: 'వసుంధర మహిళా సంఘం', cls: 'RURAL', dist: geo.nlgDistId, mnd: geo.mMiryalagudaId, gp: geo.pVemulapallyId, vlg: geo.vVemulapallyId, ulb: null, target: '300.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-NLG-009', name: 'Chaitanya Mahila Sangham (Demo)', nameTe: 'చైతన్య మహిళా సంఘం', cls: 'RURAL', dist: geo.nlgDistId, mnd: geo.mDevarakondaId, gp: geo.pChintapallyId, vlg: geo.vChintapallyId, ulb: null, target: '250.00', status: 'VERIFIED', grade: 'B' },
    { code: 'SHG-TS-NLG-010', name: 'Tejaswini Mahila Sangham (Demo)', nameTe: 'తేజస్విని మహిళా సంఘం', cls: 'RURAL', dist: geo.nlgDistId, mnd: geo.mDevarakondaId, gp: geo.pChintapallyId, vlg: geo.vChintapallyId, ulb: null, target: '250.00', status: 'PENDING', grade: 'B' },
    { code: 'SHG-TS-KRM-011', name: 'Pragathi Mahila Sangham (Demo)', nameTe: 'ప్రగతి మహిళా సంఘం', cls: 'RURAL', dist: geo.krmDistId, mnd: geo.mHuzurabadId, gp: geo.pBornapallyId, vlg: geo.vBornapallyId, ulb: null, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-KRM-012', name: 'Navodaya Mahila Sangham (Demo)', nameTe: 'నవోదయ మహిళా సంఘం', cls: 'RURAL', dist: geo.krmDistId, mnd: geo.mHuzurabadId, gp: geo.pBornapallyId, vlg: geo.vBornapallyId, ulb: null, target: '400.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-KRM-013', name: 'Sravanthi Urban SHG (Demo)', nameTe: 'స్రవంతి అర్బన్ సంఘం', cls: 'URBAN', dist: geo.krmDistId, mnd: geo.mHuzurabadId, gp: null, vlg: null, ulb: geo.ulbKarimnagarId, target: '500.00', status: 'VERIFIED', grade: 'A' },
    { code: 'SHG-TS-WGL-014', name: 'Bharathi Mahila Sangham (Demo)', nameTe: 'భారతి మహిళా సంఘం', cls: 'RURAL', dist: geo.wglDistId, mnd: geo.mNarsampetId, gp: geo.pMadikondaId, vlg: geo.vMadikondaId, ulb: null, target: '300.00', status: 'VERIFIED', grade: 'B' },
    { code: 'SHG-TS-NLG-015', name: 'Abhaya Mahila Sangham (Demo)', nameTe: 'అభయ మహిళా సంఘం', cls: 'RURAL', dist: geo.nlgDistId, mnd: geo.mMiryalagudaId, gp: geo.pVemulapallyId, vlg: geo.vVemulapallyId, ulb: null, target: '500.00', status: 'VERIFIED', grade: 'A' },
  ];

  const createdShgs: SeededShgSummary[] = [];
  const allMembers: SeededMemberSummary[] = [];
  let memberCounter = 1;

  for (let sIdx = 0; sIdx < shgSeeds.length; sIdx++) {
    const s = shgSeeds[sIdx];
    const existingShg = await prisma.shg.findUnique({ where: { groupCode: s.code } });
    const shg =
      existingShg ??
      (await prisma.shg.create({
        data: {
          groupCode: s.code,
          name: s.name,
          nameTe: s.nameTe,
          classification: s.cls,
          organizationId: orgId,
          stateId: geo.stateId,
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
      }));

    createdShgs.push({
      id: shg.id,
      groupCode: shg.groupCode,
      name: shg.name,
      target: s.target,
      districtId: s.dist,
      mandalId: s.mnd,
      villageId: s.vlg,
    });

    if (!existingShg) {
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

      await prisma.savingsAccount.create({
        data: {
          accountNumber: `SAV-CORP-${shg.groupCode}`,
          shgId: shg.id,
          accountScope: 'SHG_CORPUS',
          currentBalance: '0.00',
          totalDeposited: '0.00',
        },
      });
    }

    for (let mIdx = 0; mIdx < 10; mIdx++) {
      const fIdx = (sIdx * 3 + mIdx) % FIRST_NAMES.length;
      const lIdx = (sIdx + mIdx * 2) % LAST_NAMES.length;
      const fullName = `${FIRST_NAMES[fIdx]} ${LAST_NAMES[lIdx]}`;
      const fullNameTe = `${TE_FIRST[fIdx]} ${LAST_NAMES[lIdx]}`;
      const sysCode = `MEM-TS-${String(memberCounter).padStart(5, '0')}`;
      const synthPhone = `90000${String(10000 + memberCounter).slice(-5)}`;
      const designation =
        mIdx === 0 ? 'PRESIDENT' : mIdx === 1 ? 'SECRETARY' : mIdx === 2 ? 'TREASURER' : 'MEMBER';
      const socialCats = ['BC', 'SC', 'ST', 'OC', 'MINORITY'];

      const existingMem = await prisma.member.findUnique({ where: { systemMemberCode: sysCode } });
      const member =
        existingMem ??
        (await prisma.member.create({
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
        }));

      if (!existingMem) {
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
      }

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

  const demoPasswordHash = await argon2.hash('SakhiDemo@2026!', {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  async function upsertDemoUser(params: {
    username: string;
    email: string;
    fullName: string;
    fullNameTe: string;
    roleCodes: string[];
    memberId?: number;
    lang?: string;
    scopes: { scopeLevel: string; stateId?: number; districtId?: number; mandalId?: number; villageId?: number; shgId?: number }[];
  }) {
    const existing = await prisma.user.findUnique({ where: { username: params.username } });
    if (existing) return existing;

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

  const superAdmin = await upsertDemoUser({
    username: 'superadmin',
    email: 'superadmin@demo.sakhisetu.local',
    fullName: 'Aarav Rao (Demo Super Admin)',
    fullNameTe: 'ఆరవ్ రావు (సూపర్ అడ్మిన్)',
    roleCodes: ['SUPER_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: geo.stateId }],
  });

  const stateAdmin = await upsertDemoUser({
    username: 'state_admin',
    email: 'state.admin@demo.sakhisetu.local',
    fullName: 'Srinivas Reddy (Demo State Admin)',
    fullNameTe: 'శ్రీనివాస్ రెడ్డి (రాష్ట్ర అడ్మిన్)',
    roleCodes: ['STATE_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: geo.stateId }],
  });

  const distWarangal = await upsertDemoUser({
    username: 'dist_warangal',
    email: 'warangal.admin@demo.sakhisetu.local',
    fullName: 'Madhuri Devi (Demo Warangal Admin)',
    fullNameTe: 'మాధురి దేవి (వరంగల్ అడ్మిన్)',
    roleCodes: ['DISTRICT_ADMIN'],
    scopes: [{ scopeLevel: 'DISTRICT', stateId: geo.stateId, districtId: geo.wglDistId }],
  });

  await upsertDemoUser({
    username: 'dist_nalgonda',
    email: 'nalgonda.admin@demo.sakhisetu.local',
    fullName: 'Ramesh Babu (Demo Nalgonda Admin)',
    fullNameTe: 'రమేష్ బాబు (నల్గొండ అడ్మిన్)',
    roleCodes: ['DISTRICT_ADMIN'],
    scopes: [{ scopeLevel: 'DISTRICT', stateId: geo.stateId, districtId: geo.nlgDistId }],
  });

  await upsertDemoUser({
    username: 'mandal_narsampet',
    email: 'narsampet.admin@demo.sakhisetu.local',
    fullName: 'Prashanth Kumar (Demo Mandal Admin)',
    fullNameTe: 'ప్రశాంత్ కుమార్ (మండల అడ్మిన్)',
    roleCodes: ['MANDAL_ADMIN'],
    scopes: [{ scopeLevel: 'MANDAL', stateId: geo.stateId, districtId: geo.wglDistId, mandalId: geo.mNarsampetId }],
  });

  await upsertDemoUser({
    username: 'village_coord',
    email: 'madikonda.coord@demo.sakhisetu.local',
    fullName: 'Swapna Goud (Demo Village Coord)',
    fullNameTe: 'స్వప్న గౌడ్ (గ్రామ సమన్వయకర్త)',
    roleCodes: ['VILLAGE_COORDINATOR'],
    scopes: [{ scopeLevel: 'VILLAGE', stateId: geo.stateId, districtId: geo.wglDistId, mandalId: geo.mNarsampetId, villageId: geo.vMadikondaId }],
  });

  const financeAdmin = await upsertDemoUser({
    username: 'finance_admin',
    email: 'finance.admin@demo.sakhisetu.local',
    fullName: 'Deepika Sharma (Demo Finance Admin)',
    fullNameTe: 'దీపిక శర్మ (ఆర్థిక అడ్మిన్)',
    roleCodes: ['FINANCE_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: geo.stateId }],
  });

  const loanAdmin = await upsertDemoUser({
    username: 'loan_admin',
    email: 'loan.admin@demo.sakhisetu.local',
    fullName: 'Harish Varma (Demo Loan Admin)',
    fullNameTe: 'హరీష్ వర్మ (రుణ అడ్మిన్)',
    roleCodes: ['LOAN_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: geo.stateId }],
  });

  await upsertDemoUser({
    username: 'scheme_admin',
    email: 'scheme.admin@demo.sakhisetu.local',
    fullName: 'Priya Menon (Demo Scheme Admin)',
    fullNameTe: 'ప్రియ మీనన్ (పథకాల అడ్మిన్)',
    roleCodes: ['SCHEME_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: geo.stateId }],
  });

  await upsertDemoUser({
    username: 'audit_admin',
    email: 'audit.admin@demo.sakhisetu.local',
    fullName: 'Venkatesh Rao (Demo Audit Admin)',
    fullNameTe: 'వెంకటేష్ రావు (ఆడిట్ అడ్మిన్)',
    roleCodes: ['AUDIT_ADMIN'],
    scopes: [{ scopeLevel: 'STATE', stateId: geo.stateId }],
  });

  const foUser1 = await upsertDemoUser({
    username: 'field_officer1',
    email: 'fo.warangal@demo.sakhisetu.local',
    fullName: 'Anitha Kotha (Demo Field Officer)',
    fullNameTe: 'అనిత కొత్త (ఫీల్డ్ ఆఫీసర్)',
    roleCodes: ['FIELD_OFFICER'],
    scopes: [{ scopeLevel: 'MANDAL', stateId: geo.stateId, districtId: geo.wglDistId, mandalId: geo.mNarsampetId }],
  });

  const member1 = allMembers[0];
  const member2 = allMembers[2];
  const member3 = allMembers[14];

  const memberUser1 = await upsertDemoUser({
    username: 'member_lakshmi',
    email: 'lakshmi.member@demo.sakhisetu.local',
    fullName: member1.fullName,
    fullNameTe: member1.fullNameTe,
    roleCodes: ['SHG_PRESIDENT', 'SHG_MEMBER'],
    memberId: member1.id,
    scopes: [{ scopeLevel: 'SHG', shgId: member1.shgId }],
  });

  await upsertDemoUser({
    username: 'member_padma',
    email: 'padma.treasurer@demo.sakhisetu.local',
    fullName: member2.fullName,
    fullNameTe: member2.fullNameTe,
    roleCodes: ['SHG_TREASURER', 'SHG_MEMBER'],
    memberId: member2.id,
    scopes: [{ scopeLevel: 'SHG', shgId: member2.shgId }],
  });

  await upsertDemoUser({
    username: 'member_kavitha',
    email: 'kavitha.member@demo.sakhisetu.local',
    fullName: member3.fullName,
    fullNameTe: member3.fullNameTe,
    roleCodes: ['SHG_MEMBER'],
    memberId: member3.id,
    scopes: [{ scopeLevel: 'SHG', shgId: member3.shgId }],
  });

  return {
    createdShgs,
    allMembers,
    users: {
      superAdminId: superAdmin.id,
      stateAdminId: stateAdmin.id,
      distWarangalId: distWarangal.id,
      financeAdminId: financeAdmin.id,
      loanAdminId: loanAdmin.id,
      foUser1Id: foUser1.id,
      memberUser1Id: memberUser1.id,
    },
  };
}
