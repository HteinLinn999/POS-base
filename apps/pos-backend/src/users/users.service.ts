import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export const USER_AUTH_SELECT = {
  id: true,
  username: true,
  email: true,
  password: true,
  role: true,
  provider: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: USER_AUTH_SELECT,
    });
  }

  async findByUsername(username: string) {
    const trimmed = username.trim();
    if (!trimmed) return null;

    // အရင်ဆုံး exact match ရှာမယ်၊ မတွေ့ရင် case-insensitive ရှာမယ်
    const exactUser = await this.prisma.user.findFirst({
      where: { username: trimmed },
      select: USER_AUTH_SELECT,
    });

    if (exactUser) return exactUser;

    return this.prisma.user.findFirst({
      where: {
        username: {
          equals: trimmed,
          mode: 'insensitive',
        },
      },
      select: USER_AUTH_SELECT,
    });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: USER_AUTH_SELECT,
    });
  }
}
