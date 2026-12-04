import { Global, Module } from '@nestjs/common';
import { AuditService } from './services/audit.service';
import { CryptoService } from './services/crypto.service';
import { GeographyScopeService } from './services/geography-scope.service';
import { IdempotencyService } from './services/idempotency.service';

@Global()
@Module({
  providers: [AuditService, CryptoService, GeographyScopeService, IdempotencyService],
  exports: [AuditService, CryptoService, GeographyScopeService, IdempotencyService],
})
export class CommonModule {}
