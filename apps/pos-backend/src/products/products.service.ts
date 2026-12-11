import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';

export interface FindProductsQuery {
  search?: string;
  categoryId?: string;
  saleType?: string;
  isAlcohol?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: FindProductsQuery = {}) {
    //const { search, categoryId, saleType, isAlcohol, page = 1, limit = 10 } = query;

    //const page = Math.max(1,Number(query.page ?? 1));
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 10)));
    const skip = (page - 1) * limit;

    const trimmedSearch = query.search?.trim();
    const where: any = {};

    if (trimmedSearch) {
      where.OR = [
        { name: { contains: trimmedSearch, mode: 'insensitive' } },
        { barcode: { contains: trimmedSearch, mode: 'insensitive' } },
        { sku: { contains: trimmedSearch, mode: 'insensitive' } },
      ];
    }

    if (query.categoryId && query.categoryId !== 'ALL') {
      where.categoryId = query.categoryId;
    }

    if (query.saleType && query.saleType !== 'ALL') {
      where.saleType = query.saleType;
    }

    if (query.isAlcohol === 'true') {
      where.isAlcohol = true;
    } else if (query.isAlcohol === 'false') {
      where.isAlcohol = false;
    }

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      this.prisma.product.count({ where }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async createProduct(dto: CreateProductDto) {
    // ၁။ Barcode ရှိပြီးသား ဖြစ်နေပါက စစ်ဆေးခြင်း
    const existingProduct = await this.prisma.product.findUnique({
      where: { barcode: dto.barcode },
    });

    if (existingProduct) {
      throw new BadRequestException(
        'ဤ Barcode ဖြင့် ကုန်ပစ္စည်းစာရင်း ရှိနှင့်ပြီးသား ဖြစ်ပါသည်',
      );
    }

    // ၂။ တကယ့် ဒေတာဘေ့စ် Table ထဲသို့ သွားရောက် သိမ်းဆည်းခြင်း
    return this.prisma.product.create({
      data: {
        name: dto.name,
        barcode: dto.barcode,
        sku: dto.sku,
        price: dto.price,
        cost: dto.cost,
        stockQuantity: dto.stockQuantity,
        saleType: dto.saleType,
        unitOfMeasurement: dto.unitOfMeasurement,
        isAlcohol: dto.isAlcohol ?? false,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
        categoryId: dto.categoryId,
      },
    });
  }

  // ✅ အသစ် — Barcode နဲ့ ရှာဖွေခြင်း
  async findByBarcode(barcode: string) {
    const product = await this.prisma.product.findUnique({
      where: { barcode },
      // ✅ Frontend လိုအပ်တဲ့ field တွေပဲ ရွေး (response သေးစေဖို့)
      select: {
        id: true,
        name: true,
        barcode: true,
        price: true,
        saleType: true,
        unitOfMeasurement: true,
        stockQuantity: true,
      },
    });

    if (!product) {
      // Controller မှာ catch ဖြစ်စေဖို့ NotFoundException ကို ဒီမှာ throw
      throw new NotFoundException(
        `Barcode "${barcode}" ဖြင့် ကုန်ပစ္စည်း ရှာမတွေ့ပါ`,
      );
    }

    // ⚠️ Prisma Decimal → Number (JSON.stringify မှာ string ဖြစ်သွားတာ ကာကွယ်)
    return {
      ...product,
      price: Number(product.price),
    };
  }

  async stockInByBarcode(barcode: string, quantity: number) {
    const product = await this.prisma.product.findUnique({
      where: { barcode },
    });

    if (!product) {
      throw new NotFoundException(
        `Barcode "${barcode}" ဖြင့် ကုန်ပစ္စည်းစာရင်း ရှာမတွေ့ပါ`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedProduct = await tx.product.update({
        where: { id: product.id },
        data: {
          stockQuantity: {
            increment: quantity,
          },
        },
      });

      await tx.stockHistory.create({
        data: {
          productId: product.id,
          quantity: quantity,
          transactionType: 'STOCK_IN',
          reason:
            'မိုဘိုင်းလ်အက်ပ် (Warehouse Mobile) မှတစ်ဆင့် ပစ္စည်းအဝင်ဖြည့်ခြင်း',
        },
      });

      return updatedProduct;
    });
  }

  async getAllCategories() {
    return this.prisma.category.findMany({
      orderBy: {
        name: 'asc', // အက္ခရာစဉ်အလိုက် လှလှပပ စီတန်းထုတ်ပေးရန် 🎯
      },
    });
  }

  async getLowStockProducts() {
    return this.prisma.product.findMany({
      where: {
        stockQuantity: {
          lte: 10, // Less than or equal to 10 အား တိုက်ရိုက် စစ်ထုတ်ခိုင်းခြင်း 🎯
        },
      },
      select: {
        id: true,
        name: true,
        barcode: true,
        stockQuantity: true,
      },
    });
  }

  //Update
  async updateProduct(id: string, dto: Partial<CreateProductDto>) {
    const existing = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('ကုန်ပစ္စည်း ရှာမတွေ့ပါ');
    }

    if (dto.barcode && dto.barcode !== existing.barcode) {
      const duplicateBarcode = await this.prisma.product.findUnique({
        where: { barcode: dto.barcode },
      });
      if (duplicateBarcode) {
        throw new BadRequestException(
          'ဤ Barcode ဖြင့် ကုန်ပစ္စည်းစာရင်း ရှိနှင့်ပြီးသား ဖြစ်ပါသည်',
        );
      }
    }

    return this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.barcode !== undefined && { barcode: dto.barcode }),
        ...(dto.sku !== undefined && { sku: dto.sku }),
        ...(dto.price !== undefined && { price: dto.price }),
        ...(dto.cost !== undefined && { cost: dto.cost }),
        ...(dto.stockQuantity !== undefined && {
          stockQuantity: dto.stockQuantity,
        }),
        ...(dto.saleType !== undefined && { saleType: dto.saleType }),
        ...(dto.unitOfMeasurement !== undefined && {
          unitOfMeasurement: dto.unitOfMeasurement,
        }),
        ...(dto.isAlcohol !== undefined && { isAlcohol: dto.isAlcohol }),
        ...(dto.expiryDate !== undefined && {
          expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
        }),
        ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
      },
    });
  }

  //Delete

  async deleteProduct(id: string) {
    const existing = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('ကုန်ပစ္စည်း ရှာမတွေ့ပါ');
    }

    try {
      return await this.prisma.product.delete({
        where: { id },
      });
    } catch {
      throw new BadRequestException(
        'အရောင်းမှတ်တမ်း သို့မဟုတ် Stock History ရှိနေသဖြင့် ဤကုန်ပစ္စည်းကို ဖျက်၍ မရနိုင်ပါ',
      );
    }
  }
}
