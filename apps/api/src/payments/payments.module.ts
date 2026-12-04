import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { ReconciliationController } from './reconciliation.controller';

@Module({
  controllers: [PaymentsController, ReconciliationController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
