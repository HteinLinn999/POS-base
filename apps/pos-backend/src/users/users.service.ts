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

  findByUsername(username: string) {
    return this.prisma.user.findUnique({
      where: { username: username.trim().toLocaleLowerCase() },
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