import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ProductsController } from './products/products.controller.js';
import { ProductsService } from './products/products.service.js';
import { PrismaService } from './prisma/prisma.service.js';
import { OrdersController } from './orders/orders.controller.js';

import { BranchesModule } from './branch/branches.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { ProductsModule } from './products/products.module.js';
import { ProductBranchStockModule } from './product-branch-stock/product-branch-stock.module.js';
import { SalesModule } from './sales/sales.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    BranchesModule,
    OrdersModule,
    ProductsModule,
    ProductBranchStockModule,
    SalesModule,
    ReportsModule,
    AuthModule,
    UsersModule
  ],
  controllers: [AppController],
  providers: [
      AppService, 
      PrismaService
    ],
})
export class AppModule {}
