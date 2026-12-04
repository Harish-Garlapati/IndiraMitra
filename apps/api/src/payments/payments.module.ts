import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { ReconciliationController } from './reconciliation.controller';
import { CryptoService } from '../common/services/crypto.service';
import { AuditService } from '../common/services/audit.service';
import { IdempotencyService } from '../common/services/idempotency.service';
import { GeographyScopeService } from '../common/services/geography-scope.service';

@Module({
  controllers: [PaymentsController, ReconciliationController],
  providers: [PaymentsService, CryptoService, AuditService, IdempotencyService, GeographyScopeService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
