import { Module } from '@nestjs/common';
import { GrievancesController } from './grievances.controller';
import { AuditService } from '../common/services/audit.service';
import { GeographyScopeService } from '../common/services/geography-scope.service';

@Module({
  controllers: [GrievancesController],
  providers: [AuditService, GeographyScopeService],
})
export class GrievancesModule {}
