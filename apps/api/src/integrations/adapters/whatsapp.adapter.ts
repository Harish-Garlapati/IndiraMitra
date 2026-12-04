import { Injectable } from '@nestjs/common';
import { BaseMockSandboxAdapter } from './integration-adapter.interface';

@Injectable()
export class WhatsappAdapter extends BaseMockSandboxAdapter {
  readonly providerCode = 'WHATSAPP_GW';
  readonly providerName = 'WhatsApp Business Alert Adapter';
  protected readonly direction = 'PUSH' as const;
}
