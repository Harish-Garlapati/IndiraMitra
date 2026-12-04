import { GeographySeedContext, SeedPrismaClient } from './seed-types';

export async function seedGeography(prisma: SeedPrismaClient): Promise<GeographySeedContext> {
  const state = await prisma.state.upsert({
    where: { code: 'TS_DEMO' },
    update: {},
    create: {
      code: 'TS_DEMO',
      name: 'Telangana (Demo)',
      nameTe: 'తెలంగాణ (డెమో)',
      isDemo: true,
    },
  });

  const wglDist = await prisma.district.upsert({
    where: { code: 'WGL_DEMO' },
    update: {},
    create: { stateId: state.id, code: 'WGL_DEMO', name: 'Warangal (Demo)', nameTe: 'వరంగల్ (డెమో)' },
  });
  const nlgDist = await prisma.district.upsert({
    where: { code: 'NLG_DEMO' },
    update: {},
    create: { stateId: state.id, code: 'NLG_DEMO', name: 'Nalgonda (Demo)', nameTe: 'నల్గొండ (డెమో)' },
  });
  const krmDist = await prisma.district.upsert({
    where: { code: 'KRM_DEMO' },
    update: {},
    create: { stateId: state.id, code: 'KRM_DEMO', name: 'Karimnagar (Demo)', nameTe: 'కరీంనగర్ (డెమో)' },
  });

  const mNarsampet = await prisma.mandal.upsert({
    where: { code: 'MND_NRS' },
    update: {},
    create: { districtId: wglDist.id, code: 'MND_NRS', name: 'Narsampet (Demo)', nameTe: 'నర్సంపేట (డెమో)', classification: 'RURAL' },
  });
  const mHanamkonda = await prisma.mandal.upsert({
    where: { code: 'MND_HNK' },
    update: {},
    create: { districtId: wglDist.id, code: 'MND_HNK', name: 'Hanamkonda Urban (Demo)', nameTe: 'హనుమకొండ అర్బన్ (డెమో)', classification: 'URBAN' },
  });
  const mMiryalaguda = await prisma.mandal.upsert({
    where: { code: 'MND_MRG' },
    update: {},
    create: { districtId: nlgDist.id, code: 'MND_MRG', name: 'Miryalaguda (Demo)', nameTe: 'మిర్యాలగూడ (డెమో)', classification: 'RURAL' },
  });
  const mDevarakonda = await prisma.mandal.upsert({
    where: { code: 'MND_DVK' },
    update: {},
    create: { districtId: nlgDist.id, code: 'MND_DVK', name: 'Devarakonda (Demo)', nameTe: 'దేవరకొండ (డెమో)', classification: 'RURAL' },
  });
  const mHuzurabad = await prisma.mandal.upsert({
    where: { code: 'MND_HZB' },
    update: {},
    create: { districtId: krmDist.id, code: 'MND_HZB', name: 'Huzurabad (Demo)', nameTe: 'హుజురాబాద్ (డెమో)', classification: 'RURAL' },
  });

  const pMadikonda = await prisma.panchayat.upsert({
    where: { code: 'GP_MDK' },
    update: {},
    create: { mandalId: mNarsampet.id, code: 'GP_MDK', name: 'Madikonda GP (Demo)', nameTe: 'మడికొండ పంచాయతీ' },
  });
  const pKomatipally = await prisma.panchayat.upsert({
    where: { code: 'GP_KMT' },
    update: {},
    create: { mandalId: mNarsampet.id, code: 'GP_KMT', name: 'Komatipally GP (Demo)', nameTe: 'కోమటిపల్లి పంచాయతీ' },
  });
  const pVemulapally = await prisma.panchayat.upsert({
    where: { code: 'GP_VML' },
    update: {},
    create: { mandalId: mMiryalaguda.id, code: 'GP_VML', name: 'Vemulapally GP (Demo)', nameTe: 'వేములపల్లి పంచాయతీ' },
  });
  const pChintapally = await prisma.panchayat.upsert({
    where: { code: 'GP_CHT' },
    update: {},
    create: { mandalId: mDevarakonda.id, code: 'GP_CHT', name: 'Chintapally GP (Demo)', nameTe: 'చింతపల్లి పంచాయతీ' },
  });
  const pBornapally = await prisma.panchayat.upsert({
    where: { code: 'GP_BRN' },
    update: {},
    create: { mandalId: mHuzurabad.id, code: 'GP_BRN', name: 'Bornapally GP (Demo)', nameTe: 'బోర్నపల్లి పంచాయతీ' },
  });

  const vMadikonda = await prisma.village.upsert({
    where: { code: 'VLG_MDK' },
    update: {},
    create: { mandalId: mNarsampet.id, panchayatId: pMadikonda.id, code: 'VLG_MDK', name: 'Madikonda (Demo)', nameTe: 'మడికొండ (డెమో)', pincode: '506142' },
  });
  const vKomatipally = await prisma.village.upsert({
    where: { code: 'VLG_KMT' },
    update: {},
    create: { mandalId: mNarsampet.id, panchayatId: pKomatipally.id, code: 'VLG_KMT', name: 'Komatipally (Demo)', nameTe: 'కోమటిపల్లి (డెమో)', pincode: '506132' },
  });
  const vVemulapally = await prisma.village.upsert({
    where: { code: 'VLG_VML' },
    update: {},
    create: { mandalId: mMiryalaguda.id, panchayatId: pVemulapally.id, code: 'VLG_VML', name: 'Vemulapally (Demo)', nameTe: 'వేములపల్లి (డెమో)', pincode: '508217' },
  });
  const vChintapally = await prisma.village.upsert({
    where: { code: 'VLG_CHT' },
    update: {},
    create: { mandalId: mDevarakonda.id, panchayatId: pChintapally.id, code: 'VLG_CHT', name: 'Chintapally (Demo)', nameTe: 'చింతపల్లి (డెమో)', pincode: '508250' },
  });
  const vBornapally = await prisma.village.upsert({
    where: { code: 'VLG_BRN' },
    update: {},
    create: { mandalId: mHuzurabad.id, panchayatId: pBornapally.id, code: 'VLG_BRN', name: 'Bornapally (Demo)', nameTe: 'బోర్నపల్లి (డెమో)', pincode: '505468' },
  });

  const ulbWarangal = await prisma.urbanLocalBody.upsert({
    where: { code: 'ULB_GWMC_DEMO' },
    update: {},
    create: { stateId: state.id, districtId: wglDist.id, code: 'ULB_GWMC_DEMO', name: 'Greater Warangal ULB (Demo)', nameTe: 'వరంగల్ నగరపాలక (డెమో)', ulbType: 'MUNICIPAL_CORP', wardCount: 66 },
  });
  const ulbKarimnagar = await prisma.urbanLocalBody.upsert({
    where: { code: 'ULB_KMC_DEMO' },
    update: {},
    create: { stateId: state.id, districtId: krmDist.id, code: 'ULB_KMC_DEMO', name: 'Karimnagar ULB (Demo)', nameTe: 'కరీంనగర్ నగరపాలక (డెమో)', ulbType: 'MUNICIPAL_CORP', wardCount: 50 },
  });

  return {
    stateId: state.id,
    wglDistId: wglDist.id,
    nlgDistId: nlgDist.id,
    krmDistId: krmDist.id,
    mNarsampetId: mNarsampet.id,
    mHanamkondaId: mHanamkonda.id,
    mMiryalagudaId: mMiryalaguda.id,
    mDevarakondaId: mDevarakonda.id,
    mHuzurabadId: mHuzurabad.id,
    pMadikondaId: pMadikonda.id,
    pKomatipallyId: pKomatipally.id,
    pVemulapallyId: pVemulapally.id,
    pChintapallyId: pChintapally.id,
    pBornapallyId: pBornapally.id,
    vMadikondaId: vMadikonda.id,
    vKomatipallyId: vKomatipally.id,
    vVemulapallyId: vVemulapally.id,
    vChintapallyId: vChintapally.id,
    vBornapallyId: vBornapally.id,
    ulbWarangalId: ulbWarangal.id,
    ulbKarimnagarId: ulbKarimnagar.id,
  };
}
