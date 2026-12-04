import { Module } from '@nestjs/common';
import { ReconciliationController } from './reconciliation.controller';
import { ReconciliationService } from './reconciliation.service';
import { LedgerReconciliationService } from './ledger-reconciliation.service';

@Module({
  controllers: [ReconciliationController],
  providers: [ReconciliationService, LedgerReconciliationService],
  exports: [ReconciliationService, LedgerReconciliationService],
})
export class ReconciliationModule {}
