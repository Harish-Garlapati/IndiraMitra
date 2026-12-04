import { Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { IntegrationsService } from './integrations.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('External Integrations (Mock Sandbox Adapters)')
@ApiBearerAuth()
@Controller('integrations')
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  @RequirePermissions('integration:read')
  @Get()
  @ApiOperation({ summary: 'List integration adapter configurations, sync jobs, and logs (mock sandbox mode)' })
  async list() {
    return this.integrationsService.list();
  }

  @RequirePermissions('integration:manage')
  @Post(':code/sync-sandbox')
  @ApiOperation({ summary: 'Run sandbox dry-run synchronization for a configured integration adapter' })
  async runSandboxSync(
    @CurrentUser() user: AuthenticatedContext,
    @Param('code') code: string,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.integrationsService.runSandboxSync(user, code, req.requestId);
  }
}
