import { Injectable } from '@nestjs/common';
import { BaseMockSandboxAdapter } from './integration-adapter.interface';

@Injectable()
export class BankAdapter extends BaseMockSandboxAdapter {
  readonly providerCode = 'BANK_NEFT';
  readonly providerName = 'Partner Bank Statement / NEFT Adapter';
}
