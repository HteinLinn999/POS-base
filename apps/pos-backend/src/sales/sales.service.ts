import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
// import { CreateSaleDto } from './dto/create-sale.dto.js';
import { Prisma } from '../generated/prisma/client.js';

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  //အောက်က ကောင်တွေက မလိုအပ်တော့လို့ ဖျက်လိုက်ပီ ,  OrderService မှာ ရေးပြီးသားပါ
  // 🛡️ Atomic Transaction & Stock Check (သင့် Schema ၏ ProductBranchStock နှင့် quantity အတိုင်း)
  // async createSale(
  //   createSaleDto: CreateSaleDto,
  //   cashierId: string,
  //   branchId: string,
  // ) {
  //   return await this.prisma.$transaction(
  //     async (prismaTx: Prisma.TransactionClient) => {
  //       // ၁။ ပစ္စည်းတစ်ခုချင်းစီအတွက် လက်ကျန် (Stock) လုံလောက်မှု ရှိမရှိ စစ်ဆေးခြင်း
  //       for (const item of createSaleDto.items) {
  //         const stockRecord = await prismaTx.productBranchStock.findUnique({
  //           where: {
  //             productId_branchId: {
  //               productId: item.productId,
  //               branchId: branchId,
  //             },
  //           },
  //         });

  //         // 👈 quantity ကို စစ်ဆေးခြင်း (stockQuantity အစား quantity ဖြစ်သည်)
  //         if (!stockRecord || stockRecord.quantity < item.quantity) {
  //           throw new BadRequestException(
  //             `ကုန်ပစ္စည်း (ID: ${item.productId}) ၏ လက်ကျန်ပစ္စည်း မလုံလောက်ပါ။ (လက်ကျန်: ${stockRecord?.quantity || 0})`,
  //           );
  //         }
  //       }

  //       // ၂။ Sale Invoice နှင့် Items များ ဖန်တီးခြင်း
  //       const sale = await prismaTx.sale.create({
  //         data: {
  //           invoiceNo: createSaleDto.invoiceNo,
  //           totalAmount: createSaleDto.totalAmount,
  //           cashReceived: createSaleDto.cashReceived,
  //           changeGiven: createSaleDto.changeGiven,
  //           paymentMethod: createSaleDto.paymentMethod || 'CASH',
  //           cashierId: cashierId,
  //           branchId: branchId,
  //           saleItems: {
  //             create: createSaleDto.items.map((item) => ({
  //               productId: item.productId,
  //               quantity: item.quantity,
  //               unitPrice: item.price,
  //               subtotal: item.quantity * item.price,
  //             })),
  //           },
  //         },
  //         include: { saleItems: true },
  //       });

  //       // ၃။ သက်ဆိုင်ရာ Branch ၏ Stock Quantity ကို လျှော့ချခြင်း (quantity ကို decrement လုပ်ခြင်း)
  //       for (const item of createSaleDto.items) {
  //         await prismaTx.productBranchStock.update({
  //           where: {
  //             productId_branchId: {
  //               productId: item.productId,
  //               branchId: branchId,
  //             },
  //           },
  //           data: {
  //             quantity: {
  //               decrement: item.quantity,
  //             },
  //           },
  //         });
  //       }

  //       return {
  //         success: true,
  //         message:
  //           'အရောင်းစာရင်း မှတ်တမ်းတင်ခြင်းနှင့် စတော့ဖြတ်တောက်ခြင်း အောင်မြင်ပါပြီ။',
  //         data: sale,
  //       };
  //     },
  //   );
  // }

  // async getSalesByBranch(
  //   branchId: string,
  //   startDate?: string,
  //   endDate?: string,
  // ) {

  //   const where: Prisma.SaleWhereInput = { branchId };
  //   if (startDate && endDate) {
  //     const start = new Date(startDate);
  //     const end = new Date(endDate);

  //     if (isNaN(start.getTime()) || isNaN(end.getTime())) {
  //       throw new BadRequestException('Invalid date format');
  //     }

  //     where.createdAt = { gte: start, lte: end };
  //   }
  //   //validation စစ်ကတည်းက  date or   time ပဲ ဝင်လို့ရအောင်လဲ စစ်ထားရမယ်

  //   const sales = await this.prisma.sale.findMany({
  //     where,
  //     include: {
  //       saleItems: {
  //         include: {
  //           product: true,
  //         },
  //       },
  //     },
  //     orderBy: { createdAt: 'desc' },
  //   });

  //   const totalRevenue = sales.reduce(
  //     (sum, sale) => sum + Number(sale.totalAmount),
  //     0,
  //   );
  //   const totalOrders = sales.length;
  //   const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  //   return {
  //     summary: {
  //       totalRevenue,
  //       totalOrders,
  //       averageOrderValue,
  //     },
  //     sales,
  //   };
  // }

  async getSalesByBranch(
    branchId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const where: Prisma.SaleWhereInput = { branchId };
    //const createdAtFilter: { gte?: Date; lte?: Date } = {};

    const createdAtFilter: Prisma.DateTimeFilter = {};

    if (startDate) {
      const start = new Date(startDate);
      if (!Number.isNaN(start.getTime())) {
        throw new BadRequestException('startDate format မမှန်ကန်ပါ။');
      }
      start.setHours(0, 0, 0, 0);
      createdAtFilter.gte = start;
    }

    if (endDate) {
      const end = new Date(endDate);
      if (Number.isNaN(end.getTime())) {
        throw new BadRequestException('endDate format မမှန်ကန်ပါ။');
      }
      end.setHours(23, 59, 59, 999);
      createdAtFilter.lte = end;
    }

    if (createdAtFilter.gte || createdAtFilter.lte) {
      where.createdAt = createdAtFilter;
    }

    const sales = await this.prisma.sale.findMany({
      where,
      include: {
        saleItems: {
          include: {
            product: true,
          },
        },
        customer: true,
        cashier: {
          select: {
            id: true,
            username: true,
            role: true,
          },
        },
        branch: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const totalRevenue = sales.reduce(
      (sum, sale) => sum + Number(sale.totalAmount || 0),
      0,
    );
    const totalOrders = sales.length;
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
