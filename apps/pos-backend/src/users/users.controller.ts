import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service.js';

import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../auth/guards/roles.guard.js';
import { UserRole } from '@pos/shared-types';
import { CreateStaffDto } from './dto/create-staff.dto.js';

@Controller('users')
@UseGuards(AuthGuard('jwt'),RolesGuard)
@Roles(UserRole.ADMIN,UserRole.MANAGER)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async findAll() {
    return this.usersService.findAllStaff();
  }

  @Post()
  async create(@Body() body: { username: string; password?: string; role: UserRole; email?: string }) {
    return this.usersService.createStaff(body as CreateStaffDto);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: { username?: string; role?: UserRole }) {
    return this.usersService.updateStaff(id, body);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.usersService.removeStaff(id);
  }
}