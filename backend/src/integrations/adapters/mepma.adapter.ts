import { Injectable } from '@nestjs/common';
import { BaseMockSandboxAdapter } from './integration-adapter.interface';

@Injectable()
export class MepmaAdapter extends BaseMockSandboxAdapter {
  readonly providerCode = 'MEPMA';
  readonly providerName = 'MEPMA Urban SHG Adapter';
}
