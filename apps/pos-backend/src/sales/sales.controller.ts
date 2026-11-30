import { Public } from '../common/decorators/public.decorator.js';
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

@Controller('sales')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  // ၂။ သတ်မှတ်ထားသော Branch တစ်ခု၏ အရောင်းစာရင်းများကို နေ့စွဲအလိုက် ရှာဖွေခြင်း
  @Get('/branch/:branchId')
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.MANAGER,
    UserRole.CASHIER,
  )
  async getSalesByBranch(
    @Param('branchId') branchId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('search') search?: string,
  ) {
    if (!branchId || branchId === 'undefined' || branchId === 'null') {
      throw new BadRequestException('ဆိုင်ခွဲ ID (branchId) လိုအပ်ပါသည်။');
    }
    return await this.salesService.getSalesByBranch(branchId, {
      startDate,
      endDate,
      search,
    });
  }
}
