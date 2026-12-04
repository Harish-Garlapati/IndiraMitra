import { Module } from '@nestjs/common';
import { ReconciliationController } from './reconciliation.controller';
import { ReconciliationService } from './reconciliation.service';
import { LedgerReconciliationService } from './ledger-reconciliation.service';
import { HistoricalMigrationService } from './historical-migration.service';

@Module({
  controllers: [ReconciliationController],
  providers: [ReconciliationService, LedgerReconciliationService, HistoricalMigrationService],
  exports: [ReconciliationService, LedgerReconciliationService, HistoricalMigrationService],
})
export class ReconciliationModule {}
