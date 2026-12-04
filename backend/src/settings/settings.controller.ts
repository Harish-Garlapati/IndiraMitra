import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SettingsService, UpdateSettingDto, updateSettingSchema } from './settings.service';
import { RequirePermissions } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@ApiTags('Settings')
@ApiBearerAuth()
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @RequirePermissions('settings:manage')
  @Get()
  @ApiOperation({ summary: 'Retrieve system configuration settings' })
  async getSettings() {
    return this.settingsService.getSettings();
  }

  @RequirePermissions('settings:manage')
  @Patch()
  @ApiOperation({ summary: 'Update or create a system configuration setting' })
  async updateSetting(@Body(new ZodValidationPipe(updateSettingSchema)) body: UpdateSettingDto) {
    return this.settingsService.updateSetting(body);
  }
}
