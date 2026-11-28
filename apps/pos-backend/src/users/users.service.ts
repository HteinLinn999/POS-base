import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../generated/prisma/enums.js';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        provider: true,
        createdAt: true,
      },
    });
  }

  async createStaff(data: { username: string; password?: string; role: UserRole; email?: string }) {
    const hashedPassword = data.password ? await bcrypt.hash(data.password, 10) : null;
    return this.prisma.user.create({
      data: {
        username: data.username,
        password: hashedPassword  as string ,
        role: data.role,
        email: data.email,
        provider: 'LOCAL',
      },
    });
  }

  async updateStaff(id: string, data: { username?: string; role?: UserRole }) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('ဝန်ထမ်း မတွေ့ရှိပါ');

    return this.prisma.user.update({
      where: { id },
      data: {
        username: data.username,
        role: data.role,
      },
    });
  }

  async removeStaff(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('ဝန်ထမ်း မတွေ့ရှိပါ');

    return this.prisma.user.delete({ where: { id } });
  }
}