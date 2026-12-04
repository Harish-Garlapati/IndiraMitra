import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateDistrictDto,
  CreateMandalDto,
  CreateVillageDto,
  GeographyService,
  createDistrictSchema,
  createMandalSchema,
  createVillageSchema,
} from './geography.service';
import { RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@ApiTags('Geography')
@ApiBearerAuth()
@Controller('geography')
export class GeographyController {
  constructor(private readonly geographyService: GeographyService) {}

  @RequirePermissions('geography:read')
  @Get('tree')
  @ApiOperation({ summary: 'Retrieve cascading State -> District -> Mandal -> Panchayat/Village & ULB tree' })
  async getTree() {
    return this.geographyService.getTree();
  }

  @RequirePermissions('geography:read')
  @Get('districts')
  async getDistricts(@Query('stateId') stateId?: string) {
    return this.geographyService.getDistricts(stateId ? Number(stateId) : undefined);
  }

  @RequirePermissions('geography:read')
  @Get('mandals')
  async getMandals(@Query('districtId') districtId?: string) {
    return this.geographyService.getMandals(districtId ? Number(districtId) : undefined);
  }

  @RequirePermissions('geography:read')
  @Get('villages')
  async getVillages(@Query('mandalId') mandalId?: string) {
    return this.geographyService.getVillages(mandalId ? Number(mandalId) : undefined);
  }

  @RequirePermissions('geography:read')
  @Get('ulbs')
  async getUlbs(@Query('districtId') districtId?: string) {
    return this.geographyService.getUlbs(districtId ? Number(districtId) : undefined);
  }

  @RequirePermissions('geography:manage')
  @Post('districts')
  async createDistrict(@Body(new ZodValidationPipe(createDistrictSchema)) body: CreateDistrictDto) {
    return this.geographyService.createDistrict(body);
  }

  @RequirePermissions('geography:manage')
  @Post('mandals')
  async createMandal(@Body(new ZodValidationPipe(createMandalSchema)) body: CreateMandalDto) {
    return this.geographyService.createMandal(body);
  }

  @RequirePermissions('geography:manage')
  @Post('villages')
  async createVillage(@Body(new ZodValidationPipe(createVillageSchema)) body: CreateVillageDto) {
    return this.geographyService.createVillage(body);
  }
}
