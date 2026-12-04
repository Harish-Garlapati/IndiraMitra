import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

const createDistrictSchema = z.object({
  stateId: z.number().int().positive(),
  code: z.string().trim().min(2).max(30),
  name: z.string().trim().min(2).max(120),
  nameTe: z.string().trim().max(120).optional(),
});

const createMandalSchema = z.object({
  districtId: z.number().int().positive(),
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  nameTe: z.string().trim().max(120).optional(),
  classification: z.enum(['RURAL', 'URBAN']).default('RURAL'),
});

const createVillageSchema = z.object({
  mandalId: z.number().int().positive(),
  panchayatId: z.number().int().positive().optional(),
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  nameTe: z.string().trim().max(120).optional(),
  pincode: z.string().trim().max(12).optional(),
});

@ApiTags('Geography')
@ApiBearerAuth()
@Controller('geography')
export class GeographyController {
  constructor(private readonly prisma: PrismaService) {}

  @RequirePermissions('geography:read')
  @Get('tree')
  @ApiOperation({ summary: 'Retrieve cascading State -> District -> Mandal -> Panchayat/Village & ULB tree' })
  async getTree() {
    const states = await this.prisma.state.findMany({
      include: {
        districts: {
          include: {
            mandals: {
              include: {
                panchayats: true,
                villages: true,
              },
              orderBy: { name: 'asc' },
            },
            urbanLocalBodies: { orderBy: { name: 'asc' } },
          },
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });
    return { states };
  }

  @RequirePermissions('geography:read')
  @Get('districts')
  async getDistricts(@Query('stateId') stateId?: string) {
    return this.prisma.district.findMany({
      where: stateId ? { stateId: Number(stateId) } : undefined,
      include: { _count: { select: { mandals: true, shgs: true } } },
      orderBy: { name: 'asc' },
    });
  }

  @RequirePermissions('geography:read')
  @Get('mandals')
  async getMandals(@Query('districtId') districtId?: string) {
    return this.prisma.mandal.findMany({
      where: districtId ? { districtId: Number(districtId) } : undefined,
      include: { _count: { select: { villages: true, shgs: true } } },
      orderBy: { name: 'asc' },
    });
  }

  @RequirePermissions('geography:read')
  @Get('villages')
  async getVillages(@Query('mandalId') mandalId?: string) {
    return this.prisma.village.findMany({
      where: mandalId ? { mandalId: Number(mandalId) } : undefined,
      include: { panchayat: true, _count: { select: { shgs: true } } },
      orderBy: { name: 'asc' },
    });
  }

  @RequirePermissions('geography:read')
  @Get('ulbs')
  async getUlbs(@Query('districtId') districtId?: string) {
    return this.prisma.urbanLocalBody.findMany({
      where: districtId ? { districtId: Number(districtId) } : undefined,
      include: { _count: { select: { shgs: true } } },
      orderBy: { name: 'asc' },
    });
  }

  @RequirePermissions('geography:manage')
  @Post('districts')
  async createDistrict(@Body(new ZodValidationPipe(createDistrictSchema)) body: z.infer<typeof createDistrictSchema>) {
    return this.prisma.district.create({ data: { ...body, isDemo: true } });
  }

  @RequirePermissions('geography:manage')
  @Post('mandals')
  async createMandal(@Body(new ZodValidationPipe(createMandalSchema)) body: z.infer<typeof createMandalSchema>) {
    return this.prisma.mandal.create({ data: { ...body, isDemo: true } });
  }

  @RequirePermissions('geography:manage')
  @Post('villages')
  async createVillage(@Body(new ZodValidationPipe(createVillageSchema)) body: z.infer<typeof createVillageSchema>) {
    return this.prisma.village.create({ data: { ...body, isDemo: true } });
  }
}
