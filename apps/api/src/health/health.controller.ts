import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../database/prisma.service';
import { Public } from '../common/decorators/auth.decorators';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Platform and MariaDB database health check' })
  async getHealth() {
    let dbStatus = 'disconnected';
    let shgCount = 0;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
      shgCount = await this.prisma.shg.count();
    } catch {
      dbStatus = 'error';
    }

    return {
      success: dbStatus === 'connected',
      service: 'sakhi-setu-api',
      environment: process.env.APP_ENV || 'local',
      integrationMode: process.env.INTEGRATION_MODE || 'mock',
      database: { status: dbStatus, engine: 'mysql/mariadb', demoShgsCount: shgCount },
      disclaimer:
        'Independent Implementation Prototype — Not an officially sanctioned Government of Telangana, LokOS, SERP, or MEPMA system.',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}
