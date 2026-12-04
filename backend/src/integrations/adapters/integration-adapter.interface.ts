import { ForbiddenException } from '@nestjs/common';

export interface IntegrationSyncContext {
  providerCode: string;
  providerName: string;
  adapterMode: string;
  shgCount: number;
  requestedByUserId: number;
}

export interface IntegrationSyncResult {
  direction: 'PULL' | 'PUSH';
  recordsProcessed: number;
  recordsFailed: number;
  summaryMessage: string;
}

export interface IntegrationAdapter {
  readonly providerCode: string;
  readonly providerName: string;
  readonly supportedMode: 'MOCK_SANDBOX';
  healthCheck(): { ok: boolean; mode: 'MOCK_SANDBOX'; providerCode: string };
  executeSandboxSync(context: IntegrationSyncContext): Promise<IntegrationSyncResult>;
}

/**
 * Shared base adapter enforcing strict MOCK_SANDBOX isolation so external
 * government, banking, payment, or messaging endpoints are never called without
 * explicit authorization and credential configuration.
 */
export abstract class BaseMockSandboxAdapter implements IntegrationAdapter {
  abstract readonly providerCode: string;
  abstract readonly providerName: string;
  readonly supportedMode = 'MOCK_SANDBOX' as const;
  protected readonly direction: 'PULL' | 'PUSH' = 'PULL';

  healthCheck() {
    return {
      ok: true,
      mode: this.supportedMode,
      providerCode: this.providerCode,
    };
  }

  async executeSandboxSync(context: IntegrationSyncContext): Promise<IntegrationSyncResult> {
    if (context.adapterMode !== 'MOCK_SANDBOX') {
      throw new ForbiddenException(
        `Live external integration calls are disabled for ${context.providerCode}. Only MOCK_SANDBOX mode is permitted.`,
      );
    }

    return {
      direction: this.direction,
      recordsProcessed: context.shgCount,
      recordsFailed: 0,
      summaryMessage:
        `Sandbox dry-run adapter executed for ${context.providerName}. ` +
        `Mode: ${context.adapterMode}. No external live government/bank endpoints called.`,
    };
  }
}
