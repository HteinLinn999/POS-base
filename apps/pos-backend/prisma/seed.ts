import 'dotenv/config';
import * as bcrypt from 'bcrypt';

import { PrismaClient, SaleType } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

import { UserRole } from '@pos/shared-types';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is missing in environment configuration.');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const DEFAULT_BRANCH_ID = 'default-branch-id';
const DEFAULT_CASHIER_ID = '9f074d0e-953e-4b40-9a3d-425886616238';
const DEFAULT_ADMIN_ID = '8f074d0e-953e-4b40-9a3d-425886616239';

async function main() {
  const saltRounds = 10;
  const cashierPasswordHash = await bcrypt.hash('password123', saltRounds);
  const adminPasswordHash = await bcrypt.hash('admin123', saltRounds);

  // 1. Default Branch (HQ-001)
  const mainBranch = await prisma.branch.upsert({
    where: { code: 'HQ-001' },
    update: {
      name: 'City Mart - Main Branch (HQ)',
      address: 'Yangon, Myanmar',
      phone: '09-400000001',
      isActive: true,
    },
    create: {
      id: DEFAULT_BRANCH_ID,
      code: 'HQ-001',
      name: 'City Mart - Main Branch (HQ)',
      address: 'Yangon, Myanmar',
      phone: '09-400000001',
      isActive: true,
    },
  });

  // ═══════════════════════════════════════════════════════════
  // Step 0: တရားဝင် ဝန်ထမ်း Cashier အား အရင်ဆောက်ပေးခြင်း ⭐ (Foreign Key အောင်မြင်စေရန်)
  // ═══════════════════════════════════════════════════════════
  // 2. Staff Users (Hashed Passwords)
  await prisma.user.upsert({
    where: { username: 'cashier_01' },
    update: {
      password: cashierPasswordHash,
      role: UserRole.CASHIER,
    },
    create: {
      id: DEFAULT_CASHIER_ID,
      username: 'cashier_01',
      email: 'cashier01@citymart.local',
      password: cashierPasswordHash,
      role: UserRole.CASHIER,
      provider: 'LOCAL',
    },
  });

  await prisma.user.upsert({
    where: { username: 'admin_01' },
    update: {
      password: adminPasswordHash,
      role: UserRole.ADMIN,
    },
    create: {
      id: DEFAULT_ADMIN_ID,
      username: 'admin_01',
      email: 'admin01@citymart.local',
      password: adminPasswordHash,
      role: UserRole.ADMIN,
      provider: 'LOCAL',
    },
  });

  // 3. Categories
  // ═══════════════════════════════════════════════════════════
  // Step 1: Category များ အရင် ဖန်တီး
  // (Product က categoryId ကို မဖြစ်မနေ လိုအပ်တာကြောင့်)
  // ═══════════════════════════════════════════════════════════
  const [beverageCategory, meatCategory, snackCategory] = await Promise.all([
    prisma.category.upsert({
      where: { name: 'အချိုရည်' },
      update: {},
      create: { name: 'အချိုရည်' },
    }),
    prisma.category.upsert({
      where: { name: 'အသား' },
      update: {},
      create: { name: 'အသား' },
    }),
    prisma.category.upsert({
      where: { name: 'မုန့်' },
      update: {},
      create: { name: 'မုန့်' },
    }),
  ]);

  // ═══════════════════════════════════════════════════════════
  // Step 2: Products — Required field အားလုံး ထည့်
  // ═══════════════════════════════════════════════════════════

  // 4. Products
  const productsSeed = [
    {
      name: 'Coca-Cola 330ml',
      barcode: '8850001234567',
      sku: 'COKE-330',
      price: 1200,
      cost: 900,
      stockQuantity: 100,
      saleType: SaleType.UNIT,
      unitOfMeasurement: 'Pcs',
      isAlcohol: false,
      categoryId: beverageCategory.id,
    },
    {
      name: 'ကြက်သား (အလေးချိန်)',
      barcode: '8850009999999',
      sku: 'CHICKEN-001',
      price: 15000,
      cost: 12000,
      stockQuantity: 50,
      saleType: SaleType.WEIGHT,
      unitOfMeasurement: 'Kg',
      isAlcohol: false,
      categoryId: meatCategory.id,
    },
    {
      name: 'Myanmar Beer 330ml',
      barcode: '8850007777777',
      sku: 'BEER-MY-330',
      price: 1800,
      cost: 1400,
      stockQuantity: 200,
      saleType: SaleType.UNIT,
      unitOfMeasurement: 'Pcs',
      isAlcohol: true,
      categoryId: beverageCategory.id,
    },
    {
      name: "Lay's Chips 50g",
      barcode: '8850005555555',
      sku: 'LAYS-50',
      price: 1500,
      cost: 1100,
      stockQuantity: 300,
      saleType: SaleType.UNIT,
      unitOfMeasurement: 'Pack',
      isAlcohol: false,
      expiryDate: new Date('2026-12-31T00:00:00.000Z'),
      categoryId: snackCategory.id,
    },
  ];

  for (const item of productsSeed) {
    const product = await prisma.product.upsert({
      where: { barcode: item.barcode },
      update: {
        name: item.name,
        sku: item.sku,
        price: item.price,
        cost: item.cost,
        saleType: item.saleType,
        unitOfMeasurement: item.unitOfMeasurement,
        isAlcohol: item.isAlcohol,
        expiryDate: item.expiryDate ?? null,
        categoryId: item.categoryId,
      },
      create: item,
    });

    // 5. Sync ProductBranchStock for Main Branch
    await prisma.productBranchStock.upsert({
      where: {
        productId_branchId: {
          productId: product.id,
          branchId: mainBranch.id,
        },
      },
      update: {},
      create: {
        productId: product.id,
        branchId: mainBranch.id,
        quantity: item.stockQuantity,
      },
    });
  }

  // 6. Sample Loyalty Customer
  await prisma.customer.upsert({
    where: { phone: '09912345678' },
    update: {},
    create: {
      name: 'ဦးမောင်မောင်',
      phone: '09912345678',
      tier: 'GOLD',
      points: 1250,
      totalSpent: 250000,
    },
  });

  console.log('✅ Seed completed successfully.');

  console.log(`   📦 Categories: 3`);
  console.log(`   🛒 Products: 4`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
