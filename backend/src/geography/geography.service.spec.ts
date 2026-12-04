import { GeographyService } from './geography.service';
import { PrismaService } from '../database/prisma.service';

describe('GeographyService', () => {
  it('creates districts marked as isDemo: true and filters mandals by districtId', async () => {
    const prisma = {
      district: { create: jest.fn().mockResolvedValue({ id: 4, code: 'KMM_DEMO', isDemo: true }) },
      mandal: { findMany: jest.fn().mockResolvedValue([]) },
    } as unknown as PrismaService;

    const service = new GeographyService(prisma);
    const dist = await service.createDistrict({ stateId: 1, code: 'KMM_DEMO', name: 'Khammam (Demo)' });
    expect(dist.isDemo).toBe(true);

    await service.getMandals(1);
    expect(prisma.mandal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { districtId: 1 } }),
    );
  });
});
