import { Injectable } from '@nestjs/common';
import { BaseMockSandboxAdapter } from './integration-adapter.interface';

@Injectable()
export class StreeNidhiAdapter extends BaseMockSandboxAdapter {
  readonly providerCode = 'STREE_NIDHI';
  readonly providerName = 'Stree Nidhi Credit Federation Adapter';
}
