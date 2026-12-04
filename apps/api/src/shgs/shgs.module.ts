import { Module } from '@nestjs/common';
import { ShgsService } from './shgs.service';
import { ShgsController } from './shgs.controller';
import { GeographyScopeService } from '../common/services/geography-scope.service';
import { AuditService } from '../common/services/audit.service';

@Module({
  controllers: [ShgsController],
  providers: [ShgsService, GeographyScopeService, AuditService],
  exports: [ShgsService],
})
export class ShgsModule {}
