import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../database/prisma.service';
import { Public } from '../common/decorators/auth.decorators';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Minimal liveness probe (no sensitive runtime or table metadata)' })
  getLiveness() {
    return {
      status: 'ok',
      service: 'sakhi-setu-api',
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe verifying database connectivity without info leakage' })
  async getReadiness() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException({ status: 'unavailable', service: 'sakhi-setu-api' });
    }
    return {
      status: 'ready',
      service: 'sakhi-setu-api',
      timestamp: new Date().toISOString(),
    };
  }
}
