import { Module } from '@nestjs/common';
import { FieldOperationsController } from './field-operations.controller';
import { FieldOperationsService } from './field-operations.service';
import { SavingsModule } from '../savings/savings.module';

@Module({
  imports: [SavingsModule],
  controllers: [FieldOperationsController],
  providers: [FieldOperationsService],
  exports: [FieldOperationsService],
})
export class FieldOperationsModule {}
