import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UserRole } from '../generated/prisma/enums.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async findAll() {
    return this.usersService.findAll();
  }

  @Post()
  async create(@Body() body: { username: string; password?: string; role: UserRole; email?: string }) {
    return this.usersService.createStaff(body);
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