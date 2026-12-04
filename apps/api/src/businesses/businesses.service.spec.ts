import { BadRequestException } from '@nestjs/common';
import { BusinessesService } from './businesses.service';
import { PrismaService } from '../database/prisma.service';
import { GeographyScopeService } from '../common/services/geography-scope.service';

describe('BusinessesService', () => {
  it('computes net P&L accurately using paise arithmetic', async () => {
    const prisma = {
      sale: {
        findMany: jest.fn().mockResolvedValue([{ amount: '4800.50' }, { amount: '1200.25' }]),
      },
      businessExpense: {
        findMany: jest.fn().mockResolvedValue([{ amount: '2100.75' }]),
      },
    } as unknown as PrismaService;
    const geoScope = { buildShgWhere: jest.fn() } as unknown as GeographyScopeService;
    const service = new BusinessesService(prisma, geoScope);

    const pnl = await service.getPnl(1);
    expect(pnl).toEqual({
      revenue: '6000.75',
      expenses: '2100.75',
      netProfit: '3900.00',
    });
  });

  it('rejects order creation when product inventory is insufficient', async () => {
    const txMock = {
      product: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: 1,
          name: 'Turmeric Powder',
          unitPrice: '160.00',
          stockQuantity: 2,
        }),
      },
    };
    const prisma = {
      $transaction: jest.fn().mockImplementation(async (cb) => cb(txMock)),
    } as unknown as PrismaService;
    const geoScope = { buildShgWhere: jest.fn() } as unknown as GeographyScopeService;
    const service = new BusinessesService(prisma, geoScope);

    await expect(
      service.createOrder({
        businessProfileId: 1,
        buyerName: 'Co-op Store',
        items: [{ productId: 1, quantity: 5 }],
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
