import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import {
  ApplySchemeDto,
  SchemesService,
  SchemeStatusUpdateDto,
  applySchemeSchema,
  schemeStatusUpdateSchema,
} from './schemes.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Government Schemes (Demo)')
@ApiBearerAuth()
@Controller('schemes')
export class SchemesController {
  constructor(private readonly schemesService: SchemesService) {}

  @RequirePermissions('scheme:read')
  @Get()
  @ApiOperation({ summary: 'List demo scheme catalogue and eligibility criteria' })
  async listSchemes() {
    return this.schemesService.listSchemes();
  }

  @RequirePermissions('scheme:read')
  @Get('applications')
  async listApplications(@CurrentUser() user: AuthenticatedContext) {
    return this.schemesService.listApplications(user);
  }

  @RequirePermissions('scheme:apply')
  @Post('applications')
  async apply(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(applySchemeSchema)) body: ApplySchemeDto,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.schemesService.apply(user, body, req.requestId);
  }

  @RequirePermissions('scheme:administer')
  @Patch('applications/:id/status')
  async updateStatus(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(schemeStatusUpdateSchema)) body: SchemeStatusUpdateDto,
  ) {
    return this.schemesService.updateStatus(user, id, body);
  }

  @RequirePermissions('scheme:read')
  @Get('benefits')
  async listBenefits(@CurrentUser() user: AuthenticatedContext) {
    return this.schemesService.listBenefits(user);
  }
}
