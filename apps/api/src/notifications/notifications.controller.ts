import { Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../database/prisma.service';
import { CurrentUser } from '../common/decorators/auth.decorators';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'List in-app notifications for current authenticated user' })
  async list(@CurrentUser() user: AuthenticatedContext) {
    const items = await this.prisma.notification.findMany({
      where: { userId: user.userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unreadCount = items.filter((n) => !n.isRead).length;
    return { items, unreadCount };
  }

  @Patch(':id/read')
  async markRead(@CurrentUser() user: AuthenticatedContext, @Param('id', ParseIntPipe) id: number) {
    return this.prisma.notification.updateMany({
      where: { id, userId: user.userId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  @Post('read-all')
  async markAllRead(@CurrentUser() user: AuthenticatedContext) {
    return this.prisma.notification.updateMany({
      where: { userId: user.userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }
}
