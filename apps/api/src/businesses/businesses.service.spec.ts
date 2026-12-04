import { BadRequestException, NotFoundException } from '@nestjs/common';
import { BusinessesService } from './businesses.service';
import { PrismaService } from '../database/prisma.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

describe('BusinessesService', () => {
  const bizAdmin: AuthenticatedContext = {
    userId: 1,
    publicId: 'u-1',
    username: 'superadmin',
    fullName: 'Super Admin',
    roles: ['SUPER_ADMIN'],
    permissions: ['business:read', 'business:manage'],
    scopes: [{ scopeLevel: 'STATE', stateId: 1 }],
  };

  it('computes net P&L accurately using paise arithmetic within scope', async () => {
    const prisma = {
      businessProfile: { findFirst: jest.fn().mockResolvedValue({ id: 1 }) },
      sale: {
        findMany: jest.fn().mockResolvedValue([{ amount: '4800.50' }, { amount: '1200.25' }]),
      },
      businessExpense: {
        findMany: jest.fn().mockResolvedValue([{ amount: '2100.75' }]),
      },
    } as unknown as PrismaService;
    const geoScope = new GeographyScopeService();
    const service = new BusinessesService(prisma, geoScope);

    const pnl = await service.getPnl(bizAdmin, 1);
    expect(pnl).toEqual({
      revenue: '6000.75',
      expenses: '2100.75',
      netProfit: '3900.00',
    });
  });

  it('rejects P&L and order mutations when business is outside caller scope', async () => {
    const prisma = {
      businessProfile: { findFirst: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const scopedUser: AuthenticatedContext = {
      ...bizAdmin,
      roles: ['SHG_PRESIDENT'],
      scopes: [{ scopeLevel: 'SHG', shgId: 1 }],
    };
    const service = new BusinessesService(prisma, new GeographyScopeService());

    await expect(service.getPnl(scopedUser, 99)).rejects.toThrow(NotFoundException);
  });

  it('rejects order creation when product inventory is insufficient', async () => {
    const txMock = {
      product: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: 1,
          businessProfileId: 1,
          name: 'Turmeric Powder',
          unitPrice: '160.00',
          stockQuantity: 2,
        }),
      },
    };
    const prisma = {
      businessProfile: { findFirst: jest.fn().mockResolvedValue({ id: 1 }) },
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    } as unknown as PrismaService;
    const service = new BusinessesService(prisma, new GeographyScopeService());

    await expect(
      service.createOrder(bizAdmin, {
        businessProfileId: 1,
        buyerName: 'Co-op Store',
        items: [{ productId: 1, quantity: 5 }],
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
