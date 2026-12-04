import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

const createOrgSchema = z.object({
  stateId: z.number().int().positive().optional(),
  code: z.string().trim().min(2).max(50),
  name: z.string().trim().min(3).max(150),
  nameTe: z.string().trim().max(150).optional(),
  orgType: z.enum(['FEDERATION', 'VO', 'MS', 'SLF', 'NGO_PARTNER']).default('FEDERATION'),
  description: z.string().max(1000).optional(),
});

@ApiTags('Organizations')
@ApiBearerAuth()
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly prisma: PrismaService) {}

  @RequirePermissions('organization:read')
  @Get()
  @ApiOperation({ summary: 'List SHG federation organizations and units' })
  async list() {
    return this.prisma.organization.findMany({
      where: { deletedAt: null },
      include: {
        state: true,
        units: true,
        _count: { select: { shgs: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  @RequirePermissions('organization:manage')
  @Post()
  async create(@Body(new ZodValidationPipe(createOrgSchema)) body: z.infer<typeof createOrgSchema>) {
    return this.prisma.organization.create({
      data: { ...body, isOfficial: false },
    });
  }
}
