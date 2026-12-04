import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { RequirePermissions } from '../common/decorators/auth.decorators';

@ApiTags('Audit')
@ApiBearerAuth()
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @RequirePermissions('audit:read')
  @Get()
  @ApiOperation({ summary: 'Retrieve immutable audit trail (restricted to Audit/Finance/Super Admin)' })
  async auditLogs(
    @Query('entityType') entityType?: string,
    @Query('action') action?: string,
    @Query('limit') limit?: string,
  ) {
    return this.auditService.listLogs({
      entityType,
      action,
      limit: limit ? Number(limit) : undefined,
    });
  }
}
