import { SeedPrismaClient, SeededShgSummary } from './seed-types';

export async function seedBusinesses(prisma: SeedPrismaClient, createdShgs: SeededShgSummary[]) {
  const catSpices = await prisma.productCategory.upsert({
    where: { code: 'SPICES' },
    update: {},
    create: { code: 'SPICES', name: 'Turmeric & Spices', nameTe: 'పసుపు & మసాలాలు' },
  });
  const catTextiles = await prisma.productCategory.upsert({
    where: { code: 'HANDLOOM' },
    update: {},
    create: { code: 'HANDLOOM', name: 'Handloom & Jute Crafts', nameTe: 'చేనేత & జూట్ వస్తువులు' },
  });
  const catMillets = await prisma.productCategory.upsert({
    where: { code: 'MILLETS' },
    update: {},
    create: { code: 'MILLETS', name: 'Millets & Organic Foods', nameTe: 'చిరుధాన్యాలు' },
  });

  const existingBizCount = await prisma.businessProfile.count();
  if (existingBizCount > 0) return;

  const biz1 = await prisma.businessProfile.create({
    data: {
      shgId: createdShgs[0].id,
      businessName: 'Sneha Turmeric & Spice Collective (Demo)',
      sector: 'Food Processing',
      description: 'Women-led turmeric grinding, organic chilli powder, and millet snacks enterprise.',
    },
  });
  const biz2 = await prisma.businessProfile.create({
    data: {
      shgId: createdShgs[4].id,
      businessName: 'Udaya Jyothi Jute & Tailoring Unit (Demo)',
      sector: 'Textiles & Crafts',
      description: 'Eco-friendly conference tote bags and school uniform stitching enterprise.',
    },
  });

  const prod1 = await prisma.product.create({
    data: { businessProfileId: biz1.id, categoryId: catSpices.id, sku: 'SKU-TURM-500G', name: 'Organic Turmeric Powder (500g)', nameTe: 'సేంద్రీయ పసుపు పొడి', unit: 'Pack', unitPrice: '160.00', stockQuantity: 120 },
  });
  await prisma.product.create({
    data: { businessProfileId: biz1.id, categoryId: catMillets.id, sku: 'SKU-RAGI-1KG', name: 'Sprouted Ragi Flour (1kg)', nameTe: 'రాగి పిండి', unit: 'Pack', unitPrice: '110.00', stockQuantity: 85 },
  });
  await prisma.product.create({
    data: { businessProfileId: biz2.id, categoryId: catTextiles.id, sku: 'SKU-JUTE-BAG', name: 'Handcrafted Jute Office Tote', nameTe: 'జూట్ బ్యాగ్', unit: 'Piece', unitPrice: '240.00', stockQuantity: 60 },
  });

  const ord1 = await prisma.order.create({
    data: { orderNumber: 'ORD-2026-0001', businessProfileId: biz1.id, buyerName: 'Warangal Cooperative Mart (Demo)', totalAmount: '4800.00', status: 'DELIVERED' },
  });
  await prisma.orderItem.create({
    data: { orderId: ord1.id, productId: prod1.id, quantity: 30, unitPrice: '160.00', lineTotal: '4800.00' },
  });
  await prisma.sale.create({
    data: { businessProfileId: biz1.id, orderId: ord1.id, saleRef: 'SALE-2026-0001', amount: '4800.00' },
  });
  await prisma.businessExpense.createMany({
    data: [
      { businessProfileId: biz1.id, category: 'RAW_MATERIAL', amount: '2100.00', description: 'Raw turmeric fingers & packaging pouches' },
      { businessProfileId: biz2.id, category: 'UTILITIES', amount: '650.00', description: 'Sewing workshop electricity & maintenance' },
    ],
  });
}
