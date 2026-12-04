import { apiFetch } from '@/lib/api';
import type { SystemSettingItem } from './types';

export const settingsService = {
  getAll: () => apiFetch<SystemSettingItem[]>('/settings'),

  updateSetting: (settingKey: string, settingValue: string) =>
    apiFetch<SystemSettingItem>('/settings', {
      method: 'PATCH',
      body: JSON.stringify({ settingKey, settingValue }),
    }),
};
