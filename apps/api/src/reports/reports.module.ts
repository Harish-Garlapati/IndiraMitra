import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { GeographyScopeService } from '../common/services/geography-scope.service';

@Module({
  controllers: [ReportsController],
  providers: [GeographyScopeService],
})
export class ReportsModule {}
