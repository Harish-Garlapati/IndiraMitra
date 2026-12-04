import { Injectable } from '@nestjs/common';
import { BaseMockSandboxAdapter } from './integration-adapter.interface';

@Injectable()
export class SerpAdapter extends BaseMockSandboxAdapter {
  readonly providerCode = 'SERP';
  readonly providerName = 'SERP Telangana Portal Adapter';
}
