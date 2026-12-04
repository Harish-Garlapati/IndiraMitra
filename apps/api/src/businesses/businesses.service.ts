import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { decimalStringToPaise, paiseToDecimalString } from '@sakhisetu/shared-types';
import { PrismaService } from '../database/prisma.service';
import { AuthenticatedContext, GeographyScopeService } from '../common/services/geography-scope.service';

export const createProductSchema = z.object({
  businessProfileId: z.number().int().positive(),
  categoryId: z.number().int().positive(),
  sku: z.string().trim().min(3).max(60),
  name: z.string().trim().min(2).max(150),
  unit: z.string().trim().min(1).max(32),
  unitPrice: z.string().regex(/^\d+(\.\d{1,2})?$/),
  stockQuantity: z.number().int().min(0),
});

export const createOrderSchema = z.object({
  businessProfileId: z.number().int().positive(),
  buyerName: z.string().trim().min(2).max(150),
  items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().positive() })).min(1),
});

export const createExpenseSchema = z.object({
  businessProfileId: z.number().int().positive(),
  category: z.string().trim().min(2).max(60),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/),
  description: z.string().trim().min(3).max(255),
});

export type CreateProductDto = z.infer<typeof createProductSchema>;
export type CreateOrderDto = z.infer<typeof createOrderSchema>;
export type CreateExpenseDto = z.infer<typeof createExpenseSchema>;

@Injectable()
export class BusinessesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoScope: GeographyScopeService,
  ) {}

  async list(user: AuthenticatedContext) {
    const scopeWhere = this.geoScope.buildShgWhere(user);
    const profiles = await this.prisma.businessProfile.findMany({
      where: { deletedAt: null, shg: scopeWhere },
      include: {
        shg: { select: { id: true, groupCode: true, name: true } },
        products: { include: { category: true } },
        sales: true,
        expenses: true,
        orders: { orderBy: { orderedAt: 'desc' }, take: 5 },
      },
    });

    return profiles.map((b) => ({
      ...b,
      pnlSummary: this.computePnlSummary(b.sales, b.expenses),
    }));
  }

  async listCategories() {
    return this.prisma.productCategory.findMany();
  }

  async addProduct(body: CreateProductDto) {
    return this.prisma.$transaction(async (tx) => {
      const prod = await tx.product.create({ data: body });
      if (body.stockQuantity > 0) {
        await tx.inventoryTransaction.create({
          data: { productId: prod.id, txType: 'RESTOCK', quantity: body.stockQuantity, remarks: 'Opening stock' },
        });
      }
      return prod;
    });
  }

  async createOrder(body: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      let totalPaise = 0n;
      const lineItems: { productId: number; quantity: number; unitPrice: string; lineTotal: string }[] = [];

      for (const item of body.items) {
        const prod = await tx.product.findUniqueOrThrow({ where: { id: item.productId } });
        if (prod.stockQuantity < item.quantity) {
          throw new BadRequestException(`Insufficient inventory for ${prod.name}`);
        }
        const unitPaise = decimalStringToPaise(prod.unitPrice.toString());
        const linePaise = unitPaise * BigInt(item.quantity);
        totalPaise += linePaise;
        lineItems.push({
          productId: prod.id,
          quantity: item.quantity,
          unitPrice: prod.unitPrice.toString(),
          lineTotal: paiseToDecimalString(linePaise),
        });
        await tx.product.update({
          where: { id: prod.id },
          data: { stockQuantity: { decrement: item.quantity } },
        });
        await tx.inventoryTransaction.create({
          data: { productId: prod.id, txType: 'SALE', quantity: -item.quantity, remarks: `Order by ${body.buyerName}` },
        });
      }

      const order = await tx.order.create({
        data: {
          orderNumber: `ORD-${Date.now().toString().slice(-7)}`,
          businessProfileId: body.businessProfileId,
          buyerName: body.buyerName,
          totalAmount: paiseToDecimalString(totalPaise),
          status: 'CONFIRMED',
          items: { create: lineItems },
        },
        include: { items: true },
      });

      const sale = await tx.sale.create({
        data: {
          businessProfileId: body.businessProfileId,
          orderId: order.id,
          saleRef: `SALE-${order.orderNumber}`,
          amount: paiseToDecimalString(totalPaise),
        },
      });

      return { order, sale };
    });
  }

  async addExpense(body: CreateExpenseDto) {
    return this.prisma.businessExpense.create({ data: body });
  }

  async getPnl(id: number) {
    const [sales, expenses] = await Promise.all([
      this.prisma.sale.findMany({ where: { businessProfileId: id } }),
      this.prisma.businessExpense.findMany({ where: { businessProfileId: id } }),
    ]);
    return this.computePnlSummary(sales, expenses);
  }

  private computePnlSummary(
    sales: Array<{ amount: { toString(): string } }>,
    expenses: Array<{ amount: { toString(): string } }>,
  ) {
    const revenue = sales.reduce((acc, s) => acc + decimalStringToPaise(s.amount.toString()), 0n);
    const expense = expenses.reduce((acc, e) => acc + decimalStringToPaise(e.amount.toString()), 0n);
    return {
      revenue: paiseToDecimalString(revenue),
      expenses: paiseToDecimalString(expense),
      netProfit: paiseToDecimalString(revenue - expense),
    };
  }
}
