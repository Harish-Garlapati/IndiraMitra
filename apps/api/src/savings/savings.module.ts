import { Module } from '@nestjs/common';
import { SavingsService } from './savings.service';
import { SavingsController } from './savings.controller';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';
import { IdempotencyService } from '../common/services/idempotency.service';
import { GeographyScopeService } from '../common/services/geography-scope.service';

@Module({
  controllers: [SavingsController],
  providers: [SavingsService, CryptoService, AuditService, IdempotencyService, GeographyScopeService],
  exports: [SavingsService],
})
export class SavingsModule {}
