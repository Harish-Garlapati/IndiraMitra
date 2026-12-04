import { Injectable } from '@nestjs/common';
import { BaseMockSandboxAdapter } from './integration-adapter.interface';

@Injectable()
export class LokosAdapter extends BaseMockSandboxAdapter {
  readonly providerCode = 'LOKOS';
  readonly providerName = 'LokOS National SHG Sync Adapter';
}
