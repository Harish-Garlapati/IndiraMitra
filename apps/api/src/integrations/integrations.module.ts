import { Module } from '@nestjs/common';
import { IntegrationsController } from './integrations.controller';
import { AuditService } from '../common/services/audit.service';

@Module({
  controllers: [IntegrationsController],
  providers: [AuditService],
})
export class IntegrationsModule {}
