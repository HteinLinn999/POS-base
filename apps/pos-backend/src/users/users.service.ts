import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import * as bcrypt from 'bcrypt';
import { CreateStaffDto, UpdateStaffDto } from './dto/index.js';

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  provider: true,
  createdAt: true,
  updatedAt: true,
};
@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAllStaff() {
    return this.prisma.user.findMany({
      select: SAFE_USER_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  async createStaff(dto: CreateStaffDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictException(
        'ဤ Email ဖြင့် အကောင့်ရှိပြီးသား ဖြစ်နေပါသည်။',
      );
    }

    const hashedPassword = dto.password
      ? await bcrypt.hash(dto.password, 10)
      : null;

    const fallbackUsername = normalizedEmail.split('@')[0];
    const resolvedUsername = dto.username?.trim() || fallbackUsername;
    
    return this.prisma.user.create({
      data: {
        email: normalizedEmail,
        username: resolvedUsername,
        role: dto.role,
        provider: 'LOCAL',
        password: hashedPassword,
      },
      select: SAFE_USER_SELECT,
    });
  }

  async updateStaff(id: string, dto: UpdateStaffDto) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('ဝန်ထမ်း အချက်အလက် မတွေ့ရှိပါ။');
    }

    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) data.name = dto.name.trim() || null;
    if (dto.role !== undefined) data.role = dto.role;
    if (dto.password) {
      data.password = await bcrypt.hash(dto.password, 10);
    }

    return this.prisma.user.update({
      where: { id },
      data,
      select: SAFE_USER_SELECT,
    });
  }

  async removeStaff(id: string) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('ဝန်ထမ်း အချက်အလက် မတွေ့ရှိပါ။');
    }

    await this.prisma.user.delete({ where: { id } });
    return { deleted: true, id };
  }
}
