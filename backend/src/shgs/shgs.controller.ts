import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { z } from 'zod';
import { createShgSchema } from '../../contracts/validation';
import { ShgsService } from './shgs.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

const verifySchema = z.object({
  decision: z.enum(['VERIFIED', 'REJECTED']),
  notes: z.string().max(500).optional(),
});

@ApiTags('SHGs')
@ApiBearerAuth()
@Controller('shgs')
export class ShgsController {
  constructor(private readonly shgsService: ShgsService) {}

  @RequirePermissions('shg:read')
  @Get()
  @ApiOperation({ summary: 'List SHGs filtered by user geographic scope and query parameters' })
  async list(
    @CurrentUser() user: AuthenticatedContext,
    @Query('search') search?: string,
    @Query('districtId') districtId?: string,
    @Query('mandalId') mandalId?: string,
    @Query('villageId') villageId?: string,
    @Query('classification') classification?: string,
    @Query('verificationStatus') verificationStatus?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.shgsService.list(user, {
      search,
      districtId: districtId ? Number(districtId) : undefined,
      mandalId: mandalId ? Number(mandalId) : undefined,
      villageId: villageId ? Number(villageId) : undefined,
      classification,
      verificationStatus,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @RequirePermissions('shg:read')
  @Get(':id')
  @ApiOperation({ summary: 'Get detailed SHG profile, leadership, members, savings and loans' })
  async findOne(@CurrentUser() user: AuthenticatedContext, @Param('id') id: string) {
    return this.shgsService.findOne(user, id);
  }

  @RequirePermissions('shg:create')
  @Post()
  @ApiOperation({ summary: 'Register a new SHG with corpus savings account and verification workflow' })
  async create(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(createShgSchema)) body: z.infer<typeof createShgSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.shgsService.create(user, body, req.requestId);
  }

  @RequirePermissions('shg:verify')
  @Post(':id/verify')
  @ApiOperation({ summary: 'Verify or reject SHG registration (Maker-Checker enforced)' })
  async verify(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(verifySchema)) body: z.infer<typeof verifySchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.shgsService.verify(user, id, body.decision, body.notes, req.requestId);
  }
}
