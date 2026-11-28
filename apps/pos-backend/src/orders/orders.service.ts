import {
  Injectable,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolveBranchId(requestedBranchId?: string): Promise<string> {
    if (requestedBranchId && requestedBranchId.trim().length > 0) {
      const existingBranch = await this.prisma.branch.findUnique({
        where: { id: requestedBranchId.trim() },
        select: { id: true },
      });
      if (existingBranch) {
        return existingBranch.id;
      }
    }

    let branch = await this.prisma.branch.findFirst();
    if (!branch) {
      branch = await this.prisma.branch.create({
        data: {
          code: 'HQ-001',
          name: 'Main Branch (HQ)',
          address: 'Yangon, Myanmar',
        },
      });
    }

    return branch.id;
  }

  async checkoutOrder(dto: CreateOrderDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException(
        'ခြင်းတောင်းထဲတွင် အနည်းဆုံး ပစ္စည်း ၁ မျိုး ပါဝင်ရပါမည်',
      );
    }

    // ၁။ Idempotency key ပါလာပါက အရင်ပြီးသွားပြီးသား order ရှိ/မရှိ စစ်ဆေးခြင်း
    if (dto.idempotencyKey) {
      const existingOrder = await this.prisma.order.findFirst({
        where: { idempotencyKey: dto.idempotencyKey },
        include: {
          orderItems: true,
          customer: true,
        },
      });

      if (existingOrder) {
        const existingSale = await this.prisma.sale.findFirst({
          where: { invoiceNo: existingOrder.invoiceNo },
          include: { saleItems: true },
        });
        return { order: existingOrder, sale: existingSale };
      }
    }

    const branchId = await this.resolveBranchId(dto.branchId);

    return this.prisma.$transaction(async (tx) => {
      // Transaction ထဲမှာလည်း duplicate race condition ကို ထပ်စစ်ခြင်း
      if (dto.idempotencyKey) {
        const duplicateOrder = await tx.order.findFirst({
          where: { idempotencyKey: dto.idempotencyKey },
          include: {
            orderItems: true,
            customer: true,
          },
        });
        if (duplicateOrder) {
          const duplicateSale = await tx.sale.findFirst({
            where: { invoiceNo: duplicateOrder.invoiceNo },
            include: { saleItems: true },
          });
          return { order: duplicateOrder, sale: duplicateSale };
        }
      }

      // ၂။ Invoice sequence မှ နံပါတ်အသစ် ယူခြင်း
      await tx.$executeRawUnsafe(
        `CREATE SEQUENCE IF NOT EXISTS order_invoice_seq START 1;`,
      );
      const seqResult: any = await tx.$queryRawUnsafe(
        `SELECT nextval('order_invoice_seq')::text as next_id;`,
      );
      const rawId = seqResult && seqResult[0] ? seqResult[0].next_id : '1';
      const nextId = Number(rawId) || 1;
      const currentYear = new Date().getFullYear();
      const formattedInvoiceNo = `INV-${currentYear}-${String(nextId).padStart(5, '0')}`;

      // ၃။ Order ဖန်တီးခြင်း
      const order = await tx.order.create({
        data: {
          invoiceNo: formattedInvoiceNo,
          totalAmount: dto.totalAmount,
          cashReceived: dto.cashReceived,
          changeGiven: dto.changeGiven,
          paymentMethod: dto.paymentMethod,
          cashierId: dto.cashierId,
          branchId,
          customerId: dto.customerId || null,
          ...(dto.idempotencyKey ? { idempotencyKey: dto.idempotencyKey } : {}),
        },
      });

      // ၄။ Sale & SaleItems ဖန်တီးခြင်း
      const sale = await tx.sale.create({
        data: {
          invoiceNo: formattedInvoiceNo,
          totalAmount: dto.totalAmount,
          cashReceived: dto.cashReceived,
          changeGiven: dto.changeGiven,
          paymentMethod: dto.paymentMethod,
          cashierId: dto.cashierId,
          branchId,
          customerId: dto.customerId || null,
          saleItems: {
            create: dto.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
            })),
          },
        },
        include: {
          saleItems: true,
        },
      });

      // ၅။ Item တစ်ခုချင်းစီအတွက် Stock စစ်ဆေး၊ Branch Stock လျှော့ချ၊ Global Stock လျှော့ချ၊ History မှတ်တမ်းတင်ခြင်း
      for (const item of dto.items) {
        if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
          throw new BadRequestException(
            `ကုန်ပစ္စည်း ID (${item.productId}) အတွက် အရေအတွက် မမှန်ကန်ပါ`,
          );
        }

        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product || product.stockQuantity < item.quantity) {
          throw new BadRequestException(
            `ကုန်ပစ္စည်း: ${product?.name || 'Unknown'} သည် လက်ကျန်မလောက်ပါသဖြင့် ရောင်းချ၍မရပါ`,
          );
        }

        // Branch stock ရှိလျှင် branch stock ကိုပါ atomic လျှော့ချခြင်း
        const branchStockRecord = await tx.productBranchStock.findUnique({
          where: {
            productId_branchId: {
              productId: item.productId,
              branchId,
            },
          },
        });

        if (branchStockRecord) {
          const updatedBranchStock = await tx.productBranchStock.updateMany({
            where: {
              productId: item.productId,
              branchId,
              quantity: { gte: item.quantity },
            },
            data: {
              quantity: { decrement: item.quantity },
            },
          });

          if (updatedBranchStock.count === 0) {
            throw new ConflictException(
              `ဆိုင်ခွဲလက်ကျန် မလောက်ပါ: ${product.name}`,
            );
          }
        }

        await tx.orderItem.create({
          data: {
            orderId: order.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          },
        });

        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: {
              decrement: item.quantity,
            },
          },
        });

        await tx.stockHistory.create({
          data: {
            productId: item.productId,
            branchId,
            quantity: item.quantity,
            transactionType: 'STOCK_OUT',
            reason: `အရောင်းဘောက်ချာ ID: ${order.id} (${formattedInvoiceNo}) ဖြင့် ရောင်းထွက်ခြင်း`,
          },
        });
      }

      // ၆။ Customer ပါလာပါက Points ပေါင်းထည့်ပေးခြင်း
      if (dto.customerId) {
        const earnedPoints = Math.floor(dto.totalAmount / 1000);
        await tx.customer.update({
          where: { id: dto.customerId },
          data: {
            points: { increment: earnedPoints },
            totalSpent: { increment: dto.totalAmount },
          },
        });
      }

      const fullOrder = await tx.order.findUnique({
        where: { id: order.id },
        include: {
          orderItems: true,
          customer: true,
        },
      });

      return { order: fullOrder ?? order, sale };
    });
  }

  async getAllOrders() {
    const orders = await this.prisma.order.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        orderItems: {
          include: {
            product: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    return orders.map((order) => ({
      ...order,
      totalAmount: Number(order.totalAmount),
      cashReceived: Number(order.cashReceived),
      changeGiven: Number(order.changeGiven),
      orderItems: order.orderItems.map((item) => ({
        ...item,
        unitPrice: Number(item.unitPrice),
        quantity: Number(item.quantity),
      })),
    }));
  }

  // `create` ကိုလည်း `checkoutOrder` နဲ့ တူညီတဲ့ business rule / stock / sequence သုံးစေခြင်း
  async create(createOrderDto: CreateOrderDto) {
    const result = await this.checkoutOrder(createOrderDto);
    return result.order;
  }
}