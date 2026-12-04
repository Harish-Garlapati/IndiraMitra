import { Injectable } from '@nestjs/common';
import { BaseMockSandboxAdapter } from './integration-adapter.interface';

@Injectable()
export class SmsAdapter extends BaseMockSandboxAdapter {
  readonly providerCode = 'SMS_GW';
  readonly providerName = 'SMS Notification Gateway Adapter';
  protected readonly direction = 'PUSH' as const;
}
