import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateOrganizationDto,
  OrganizationsService,
  createOrgSchema,
} from './organizations.service';
import { RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@ApiTags('Organizations')
@ApiBearerAuth()
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @RequirePermissions('organization:read')
  @Get()
  @ApiOperation({ summary: 'List SHG federation organizations and units' })
  async list() {
    return this.organizationsService.list();
  }

  @RequirePermissions('organization:manage')
  @Post()
  async create(@Body(new ZodValidationPipe(createOrgSchema)) body: CreateOrganizationDto) {
    return this.organizationsService.create(body);
  }
}
