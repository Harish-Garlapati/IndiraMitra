import { Module } from '@nestjs/common';
import { FieldOperationsController } from './field-operations.controller';
import { SavingsModule } from '../savings/savings.module';
import { AuditService } from '../common/services/audit.service';

@Module({
  imports: [SavingsModule],
  controllers: [FieldOperationsController],
  providers: [AuditService],
})
export class FieldOperationsModule {}
