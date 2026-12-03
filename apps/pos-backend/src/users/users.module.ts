import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { StaffService } from './staff..service.js';

@Module({
  imports: [PrismaModule],
  controllers: [UsersController],
  providers: [UsersService,StaffService],
  exports: [UsersService,StaffService],
})
export class UsersModule {}
