import { Module } from '@nestjs/common';
import { MeetingsController } from './meetings.controller';
import { AuditService } from '../common/services/audit.service';
import { GeographyScopeService } from '../common/services/geography-scope.service';

@Module({
  controllers: [MeetingsController],
  providers: [AuditService, GeographyScopeService],
})
export class MeetingsModule {}
