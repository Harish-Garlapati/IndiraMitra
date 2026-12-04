import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';

export const updateSettingSchema = z.object({
  settingKey: z.string().min(2),
  settingValue: z.string().min(1),
});

export type UpdateSettingDto = z.infer<typeof updateSettingSchema>;

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings() {
    return this.prisma.systemSetting.findMany({ orderBy: { settingKey: 'asc' } });
  }

  async updateSetting(body: UpdateSettingDto) {
    return this.prisma.systemSetting.upsert({
      where: { settingKey: body.settingKey },
      update: { settingValue: body.settingValue },
      create: {
        settingKey: body.settingKey,
        settingValue: body.settingValue,
        category: 'GENERAL',
      },
    });
  }
}
