import {
  Controller,
  Post,
  Body,
  UsePipes,
  ValidationPipe,
  Get,
  UseGuards
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';

import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';

import { OrdersService } from './orders.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UserRole } from '@pos/shared-types';


@Controller('orders')
@UseGuards(AuthGuard('jwt'), RolesGuard)  
export class OrdersController {
  constructor(private readonly orderService: OrdersService) {}

  @Get()
  async findAll() {
    return this.orderService.getAllOrders();
  }

  @Post('checkout')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.CASHIER)
  async checkout(@Body() CreateOrderDto: CreateOrderDto) {
    return this.orderService.checkoutOrder(CreateOrderDto);
  }
}
