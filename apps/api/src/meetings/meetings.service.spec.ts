import { NotFoundException } from '@nestjs/common';
import { MeetingsService } from './meetings.service';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

describe('MeetingsService', () => {
  const user: AuthenticatedContext = {
    userId: 5,
    publicId: 'user-5',
    username: 'member_lakshmi',
    fullName: 'Lakshmi Boini',
    roles: ['SHG_PRESIDENT'],
    permissions: ['meeting:read', 'meeting:manage'],
    scopes: [{ scopeLevel: 'SHG', shgId: 1 }],
  };

  it('throws NotFoundException when meeting is outside user geographic scope', async () => {
    const prisma = { meeting: { findFirst: jest.fn().mockResolvedValue(null) } } as unknown as PrismaService;
    const geoScope = { buildShgWhere: jest.fn().mockReturnValue({ id: 1 }) } as unknown as GeographyScopeService;
    const audit = { log: jest.fn() } as unknown as AuditService;

    const service = new MeetingsService(prisma, geoScope, audit);
    await expect(service.findOne(user, 999)).rejects.toThrow(NotFoundException);
  });

  it('records attendance and marks meeting COMPLETED atomically', async () => {
    const txMock = {
      meetingAttendance: { upsert: jest.fn().mockResolvedValue({}) },
      meeting: { update: jest.fn().mockResolvedValue({ id: 3, status: 'COMPLETED' }) },
    };
    const prisma = { $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)) } as unknown as PrismaService;
    const geoScope = { buildShgWhere: jest.fn() } as unknown as GeographyScopeService;
    const audit = { log: jest.fn() } as unknown as AuditService;

    const service = new MeetingsService(prisma, geoScope, audit);
    const res = await service.recordAttendance(3, {
      records: [
        { memberId: 1, status: 'PRESENT' },
        { memberId: 2, status: 'ABSENT' },
      ],
    });

    expect(res).toEqual({ meetingId: 3, recorded: 2 });
    expect(txMock.meetingAttendance.upsert).toHaveBeenCalledTimes(2);
    expect(txMock.meeting.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: { status: 'COMPLETED' },
    });
  });
});
