import { SettingsService } from './settings.service';
import { PrismaService } from '../database/prisma.service';

describe('SettingsService', () => {
  const findMany = jest.fn();
  const upsert = jest.fn();
  const prisma = {
    systemSetting: { findMany, upsert },
  } as unknown as PrismaService;

  let service: SettingsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SettingsService(prisma);
  });

  it('lists settings ordered by settingKey ascending', async () => {
    findMany.mockResolvedValue([{ settingKey: 'financial.currency', settingValue: 'INR' }]);

    const res = await service.getSettings();
    expect(res).toHaveLength(1);
    expect(findMany).toHaveBeenCalledWith({ orderBy: { settingKey: 'asc' } });
  });

  it('upserts setting values preserving GENERAL category on new keys', async () => {
    upsert.mockResolvedValue({ settingKey: 'ui.banner', settingValue: 'true' });

    const res = await service.updateSetting({ settingKey: 'ui.banner', settingValue: 'true' });
    expect(res.settingKey).toBe('ui.banner');
    expect(upsert).toHaveBeenCalledWith({
      where: { settingKey: 'ui.banner' },
      update: { settingValue: 'true' },
      create: {
        settingKey: 'ui.banner',
        settingValue: 'true',
        category: 'GENERAL',
      },
    });
  });
});
