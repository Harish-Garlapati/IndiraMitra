import { Controller, Get, Header, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Reports, Analytics & MIS')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @RequirePermissions('dashboard:view')
  @Get('summary')
  @ApiOperation({ summary: 'Live DB-computed administrative dashboard summary (geo-scoped)' })
  async getSummary(
    @CurrentUser() user: AuthenticatedContext,
    @Query('districtId') districtId?: string,
    @Query('mandalId') mandalId?: string,
  ) {
    return this.reportsService.getSummary(
      user,
      districtId ? Number(districtId) : undefined,
      mandalId ? Number(mandalId) : undefined,
    );
  }

  @RequirePermissions('dashboard:view')
  @Get('member-dashboard')
  @ApiOperation({ summary: 'Live DB-computed member portal dashboard' })
  async getMemberDashboard(
    @CurrentUser() user: AuthenticatedContext,
    @Query('memberId') memberIdParam?: string,
  ) {
    return this.reportsService.getMemberDashboard(
      user,
      memberIdParam ? Number(memberIdParam) : undefined,
    );
  }

  @RequirePermissions('report:export')
  @Get('export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @ApiOperation({ summary: 'Export non-PII MIS reports in CSV format' })
  async exportCsv(
    @CurrentUser() user: AuthenticatedContext,
    @Query('type') type: string = 'shg-performance',
    @Res() res: Response,
  ) {
    const { csv, filename } = await this.reportsService.exportCsv(user, type);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  }
}
