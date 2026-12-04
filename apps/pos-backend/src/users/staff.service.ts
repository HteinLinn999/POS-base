import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserRole } from '@pos/shared-types';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateStaffDto, UpdateStaffDto } from './dto/index.js';
import { UsersService } from './users.service.js';

const SAFE_STAFF_SELECT = {
  id: true,
  username: true,
  email: true,
  role: true,
  provider: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class StaffService {
  private readonly saltRounds = 10;

  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  async findAllStaff() {
    return this.prisma.user.findMany({
      select: SAFE_STAFF_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findStaffById(id: string) {
    const staff = await this.usersService.findById(id);
    if (!staff) {
      throw new NotFoundException('ဝန်ထမ်း အချက်အလက် မတွေ့ရှိပါ။');
    }

    const { password: _password, ...safeStaff } = staff;
    return safeStaff;
  }

  async createStaff(dto: CreateStaffDto, actorRole?: UserRole) {
    if (
      dto.role === UserRole.SUPER_ADMIN &&
      actorRole !== UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenException('SUPER_ADMIN အကောင့် ဖန်တီးခွင့် မရှိပါ။');
    }

    const normalizedEmail = dto.email.trim().toLowerCase();
    const resolvedUsername = (
      dto.username?.trim().toLowerCase() || normalizedEmail.split('@')[0]
    ).trim();

    if (!resolvedUsername) {
      throw new BadRequestException('Username ထည့်သွင်းရန် လိုအပ်ပါသည်။');
    }

    const [existingEmail, existingUsername] = await Promise.all([
      this.usersService.findByEmail(normalizedEmail),
      this.usersService.findByUsername(resolvedUsername),
    ]);

    if (existingEmail) {
      throw new ConflictException(
        'ဤ Email ဖြင့် အကောင့်ရှိပြီးသား ဖြစ်နေပါသည်။',
      );
    }

    if (existingUsername) {
      throw new ConflictException(
        'ဤ Username ဖြင့် အကောင့်ရှိပြီးသား ဖြစ်နေပါသည်။',
      );
    }

    const hashedPassword = dto.password
      ? await bcrypt.hash(dto.password, this.saltRounds)
      : null;

    return this.prisma.user.create({
      data: {
        email: normalizedEmail,
        username: resolvedUsername,
        role: dto.role,
        provider: 'LOCAL',
        password: hashedPassword,
        //   isActive: true,
        isActive: dto.isActive ?? true,
      },
      select: SAFE_STAFF_SELECT,
    });
  }

  async updateStaff(id: string, dto: UpdateStaffDto , actorRole?: UserRole) {
    const existing = await this.usersService.findById(id);
    if (!existing) {
      throw new NotFoundException('ဝန်ထမ်း အချက်အလက် မတွေ့ရှိပါ။');
    }

    const data: {
      username?: string;
      email?: string;
      role?: UpdateStaffDto['role'];
      isActive?: boolean;
      password?: string;
    } = {};

    if (dto.username !== undefined) {
      const normalizedUsername = dto.username.trim().toLowerCase();
      if (!normalizedUsername) {
        throw new BadRequestException('Username အလွတ်ထား၍ မရပါ။');
      }

      if (normalizedUsername !== existing.username) {
        const duplicateUsername =
          await this.usersService.findByUsername(normalizedUsername);
        if (duplicateUsername) {
          throw new ConflictException(
            'ဤ Username ဖြင့် အကောင့်ရှိပြီးသား ဖြစ်နေပါသည်။',
          );
        }
      }
      data.username = normalizedUsername;
    }

    if (dto.email !== undefined) {
      const normalizedEmail = dto.email.trim().toLowerCase();
      if (normalizedEmail !== existing.email) {
        const duplicateEmail =
          await this.usersService.findByEmail(normalizedEmail);
        if (duplicateEmail) {
          throw new ConflictException(
            'ဤ Email ဖြင့် အကောင့်ရှိပြီးသား ဖြစ်နေပါသည်။',
          );
        }
      }
      data.email = normalizedEmail;
    }

    if (dto.role !== undefined) {
      data.role = dto.role;
    }

    if (dto.isActive !== undefined) {
      data.isActive = dto.isActive;
    }

    if (dto.password?.trim()) {
      data.password = await bcrypt.hash(dto.password.trim(), this.saltRounds);
    }

    return this.prisma.user.update({
      where: { id },
      data,
      select: SAFE_STAFF_SELECT,
    });
  }

  async removeStaff(id: string, currentUserId?: string , actorRole?: UserRole) {
    if (currentUserId && currentUserId === id) {
      throw new BadRequestException('မိမိအကောင့်ကို ကိုယ်တိုင် ဖျက်၍ မရပါ။');
    }

    const existing = await this.usersService.findById(id);
    if (!existing) {
      throw new NotFoundException('ဝန်ထမ်း အချက်အလက် မတွေ့ရှိပါ။');
    }

    if (existing.role === UserRole.SUPER_ADMIN && actorRole !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        'SUPER_ADMIN အကောင့်ကို ဖျက်ခွင့် မရှိပါ။',
      );
    }

    await this.prisma.user.delete({ where: { id } });
    return { deleted: true, id };
  }
}
