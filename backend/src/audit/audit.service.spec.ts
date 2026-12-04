import { AuditService } from './audit.service';
import { PrismaService } from '../database/prisma.service';

describe('AuditService', () => {
  const findMany = jest.fn();
  const prisma = {
    auditLog: { findMany },
  } as unknown as PrismaService;

  let service: AuditService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuditService(prisma);
  });

  it('applies default limit 100 and caps maximum limit at 200', async () => {
    findMany.mockResolvedValue([]);

    await service.listLogs();
    expect(findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    await service.listLogs({ entityType: 'SHG', action: 'VERIFY', limit: 999 });
    expect(findMany).toHaveBeenCalledWith({
      where: {
        entityType: 'SHG',
        action: { contains: 'VERIFY' },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  });

  it('clamps non-positive limit to at least 1', async () => {
    findMany.mockResolvedValue([]);

    await service.listLogs({ limit: -5 });
    expect(findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: { createdAt: 'desc' },
      take: 1,
    });
  });
});
