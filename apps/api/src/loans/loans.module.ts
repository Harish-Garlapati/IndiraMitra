import { Module } from '@nestjs/common';
import { LoansService } from './loans.service';
import { LoansController } from './loans.controller';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';
import { IdempotencyService } from '../common/services/idempotency.service';
import { GeographyScopeService } from '../common/services/geography-scope.service';

@Module({
  controllers: [LoansController],
  providers: [LoansService, CryptoService, AuditService, IdempotencyService, GeographyScopeService],
  exports: [LoansService],
})
export class LoansModule {}
