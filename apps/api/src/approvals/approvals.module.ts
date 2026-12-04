import { Module } from '@nestjs/common';
import { ApprovalsController } from './approvals.controller';
import { AuditService } from '../common/services/audit.service';

@Module({
  controllers: [ApprovalsController],
  providers: [AuditService],
})
export class ApprovalsModule {}
