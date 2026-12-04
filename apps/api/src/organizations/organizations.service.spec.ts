import { OrganizationsService } from './organizations.service';
import { PrismaService } from '../database/prisma.service';

describe('OrganizationsService', () => {
  it('always creates new prototype organizations with isOfficial: false', async () => {
    const prisma = {
      organization: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockResolvedValue({ id: 2, code: 'VO_DEMO', isOfficial: false }),
      },
    } as unknown as PrismaService;

    const service = new OrganizationsService(prisma);
    const created = await service.create({ code: 'VO_DEMO', name: 'Village Demo Org', orgType: 'VO' });

    expect(created.isOfficial).toBe(false);
    expect(prisma.organization.create).toHaveBeenCalledWith({
      data: { code: 'VO_DEMO', name: 'Village Demo Org', orgType: 'VO', isOfficial: false },
    });
  });
});
