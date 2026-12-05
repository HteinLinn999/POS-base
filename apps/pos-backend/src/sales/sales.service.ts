import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  async getSalesByBranch(
    branchId: string,
    query?: { startDate?: string; endDate?: string; search?: string },
  ) {
    const createdAtFilter: Prisma.DateTimeFilter = {};
    if (query?.startDate) {
      createdAtFilter.gte = new Date(query.startDate);
    }
    if (query?.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      createdAtFilter.lte = end;
    }

    const where: Prisma.SaleWhereInput = {
      branchId,
      ...(Object.keys(createdAtFilter).length > 0 && {
        createdAt: createdAtFilter,
      }),
      ...(query?.search && {
        OR: [
          { invoiceNo: { contains: query.search, mode: 'insensitive' } },
          {
            customer: {
              name: { contains: query.search, mode: 'insensitive' },
            },
          },
        ],
      }),
    };

    const sales = await this.prisma.sale.findMany({
      where,
      include: {
        saleItems: {
          include: {
            product: {
              select: { id: true, name: true, sku: true, barcode: true },
            },
          },
        },
        cashier: {
          select: { id: true, username: true, email: true },
        },
        customer: {
          select: { id: true, name: true, phone: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalOrders = sales.length;
    const totalRevenue = sales.reduce(
      (sum, sale) => sum + Number(sale.totalAmount ?? 0),
      0,
    );
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    return {
      summary: {
        totalRevenue,
        totalOrders,
        averageOrderValue,
      },
      sales,
    };
  }
}