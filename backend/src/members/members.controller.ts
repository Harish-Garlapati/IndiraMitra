import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { z } from 'zod';
import { createMemberSchema } from '../../contracts/validation';
import { MembersService } from './members.service';
import { CurrentUser, RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

const verifyMemberSchema = z.object({
  decision: z.enum(['VERIFIED', 'REJECTED']),
  notes: z.string().max(500).optional(),
});

@ApiTags('Members')
@ApiBearerAuth()
@Controller('members')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @RequirePermissions('member:read')
  @Get()
  @ApiOperation({ summary: 'List SHG members within geographic scope with PII masking' })
  async list(
    @CurrentUser() user: AuthenticatedContext,
    @Query('search') search?: string,
    @Query('shgId') shgId?: string,
    @Query('verificationStatus') verificationStatus?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.membersService.list(user, {
      search,
      shgId: shgId ? Number(shgId) : undefined,
      verificationStatus,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @RequirePermissions('member:read')
  @Get(':id')
  @ApiOperation({ summary: 'Get member detail with privacy controls and masked bank info' })
  async findOne(@CurrentUser() user: AuthenticatedContext, @Param('id') id: string) {
    return this.membersService.findOne(user, id);
  }

  @RequirePermissions('member:create')
  @Post()
  @ApiOperation({ summary: 'Register new SHG member with DPDP consent and savings account' })
  async create(
    @CurrentUser() user: AuthenticatedContext,
    @Body(new ZodValidationPipe(createMemberSchema)) body: z.infer<typeof createMemberSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.membersService.create(user, body, req.requestId);
  }

  @RequirePermissions('member:verify')
  @Post(':id/verify')
  @ApiOperation({ summary: 'Verify or reject member onboarding record' })
  async verify(
    @CurrentUser() user: AuthenticatedContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(verifyMemberSchema)) body: z.infer<typeof verifyMemberSchema>,
    @Req() req: Request & { requestId?: string },
  ) {
    return this.membersService.verify(user, id, body.decision, body.notes, req.requestId);
  }
}
