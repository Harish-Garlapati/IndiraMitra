import { Injectable } from '@nestjs/common';
import { BaseMockSandboxAdapter } from './integration-adapter.interface';

@Injectable()
export class UpiAdapter extends BaseMockSandboxAdapter {
  readonly providerCode = 'UPI_GATEWAY';
  readonly providerName = 'UPI Payment Webhook Adapter';
}
