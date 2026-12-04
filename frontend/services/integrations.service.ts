import { apiFetch } from '@/lib/api';
import type { IntegrationConfigItem } from './types';

export const integrationsService = {
  list: () => apiFetch<IntegrationConfigItem[]>('/integrations'),

  runSandboxSync: (code: string) =>
    apiFetch<{ id: number; jobCode: string; status: string }>(`/integrations/${code}/sync-sandbox`, {
      method: 'POST',
    }),
};
