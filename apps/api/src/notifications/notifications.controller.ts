import { Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { CurrentUser } from '../common/decorators/auth.decorators';
import { AuthenticatedContext } from '../common/services/geography-scope.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List in-app notifications for current authenticated user' })
  async list(@CurrentUser() user: AuthenticatedContext) {
    return this.notificationsService.listForUser(user.userId);
  }

  @Patch(':id/read')
  async markRead(@CurrentUser() user: AuthenticatedContext, @Param('id', ParseIntPipe) id: number) {
    return this.notificationsService.markRead(user.userId, id);
  }

  @Post('read-all')
  async markAllRead(@CurrentUser() user: AuthenticatedContext) {
    return this.notificationsService.markAllRead(user.userId);
  }
}
