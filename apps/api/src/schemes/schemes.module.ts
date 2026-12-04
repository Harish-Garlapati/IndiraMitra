import { Module } from '@nestjs/common';
import { SchemesController } from './schemes.controller';
import { AuditService } from '../common/services/audit.service';
import { GeographyScopeService } from '../common/services/geography-scope.service';

@Module({
  controllers: [SchemesController],
  providers: [AuditService, GeographyScopeService],
})
export class SchemesModule {}
