import { NotificationsService } from './notifications.service';
import { PrismaService } from '../database/prisma.service';

describe('NotificationsService', () => {
  it('computes unreadCount and scopes read updates strictly to userId', async () => {
    const prisma = {
      notification: {
        findMany: jest.fn().mockResolvedValue([
          { id: 1, isRead: false },
          { id: 2, isRead: true },
          { id: 3, isRead: false },
        ]),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    } as unknown as PrismaService;

    const service = new NotificationsService(prisma);
    const list = await service.listForUser(15);
    expect(list.unreadCount).toBe(2);

    await service.markRead(15, 1);
    expect(prisma.notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1, userId: 15 },
      }),
    );
  });
});
