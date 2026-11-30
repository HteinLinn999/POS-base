import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SalesService } from './sales.service.js';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../common/guards/roles.guard.js';

import { Roles } from '../common/decorators/roles.decorator.js'; 
import { UserRole } from '@pos/shared-types';
//import { CreateSaleDto } from './dto/create-sale.dto.js';

@Controller('sales')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  // ၁။ အရောင်းအသစ်ပြုလုပ်ခြင်းနှင့် စတော့ဖြတ်ခြင်း (Cashier သို့မဟုတ် Admin)
  //useStore  ထဲမှာရေးပြီးပြီ
  // @Post()
  // async createSale(@Body() createSaleDto: CreateSaleDto, @Req() req: any) {
  //   // JWT Token မှတစ်ဆင့် ရလာသည့် logged in user ၏ id နှင့် branchId ကို ယူသုံးခြင်း
  //   const cashierId = req.user.id;
  //   const branchId = req.user.branchId || createSaleDto.branchId; // DTO ထဲတွင် branchId ပါလျှင် သို့မဟုတ် user token မှ ယူရန်

  //   return await this.salesService.createSale(
  //     createSaleDto,
  //     cashierId,
  //     branchId,
  //   );
  // }

  // ၂။ သတ်မှတ်ထားသော Branch တစ်ခု၏ အရောင်းစာရင်းများကို နေ့စွဲအလိုက် ရှာဖွေခြင်း
  @Get('/branch/:branchId')
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.CASHIER)
  async getSalesByBranch(
    @Param('branchId') branchId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    if (!branchId || branchId === 'undefined' || branchId === 'null') {
      throw new BadRequestException('ဆိုင်ခွဲ ID (branchId) လိုအပ်ပါသည်။');
    }
    return await this.salesService.getSalesByBranch(
      branchId,
      startDate,
      endDate,
    );
  }
}
