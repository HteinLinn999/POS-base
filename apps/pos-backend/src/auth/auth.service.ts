import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RegisterDto, LoginDto } from './dto/auth.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  private signToken(user: { id: string | number; username: string; role: string }) {
    const payload = { sub: user.id, username: user.username, role: user.role };
    return this.jwtService.sign(payload);
  }

  private async generateUniqueUsername(baseUsername: string): Promise<string> {
    const cleanBase = (baseUsername || 'user')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '_') || 'user';

    let candidate = cleanBase;
    let counter = 1;

    while (await this.checkUsernameExists(candidate)) {
      candidate = `${cleanBase}_${counter}`;
      counter += 1;
    }

    return candidate;
  }

  async register(registerDto: RegisterDto) {
    const { username, email, password } = registerDto;
    const normalizedUsername = username.trim();
    const existingUser = await this.checkUsernameExists(normalizedUsername);

    if (existingUser) {
      throw new BadRequestException(
        'ဤအမည်ဖြင့် အကောင့်ရှိနှင့်ပြီးသား ဖြစ်ပါသည်။',
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: {
        username: normalizedUsername,
        email: email?.trim() || null,
        password: hashedPassword,
        role: 'CASHIER',
        provider: 'LOCAL',
      },
    });

    const accessToken = this.signToken(user);
    const safeUser = { id: user.id, username: user.username, role: user.role };

    return {
      success: true,
      message: 'အကောင့်အသစ် ဖန်တီးခြင်း အောင်မြင်ပါပြီ',
      accessToken,
      user: safeUser,
      // data: safeUser,
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { username: loginDto.username.trim() },
    });

    if (!user || !user.password) {
      throw new UnauthorizedException(
        'အကောင့်အမည် သို့မဟုတ် လျှို့ဝှက်နံပါတ် မှားယွင်းနေပါသည်။',
      );
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException(
        'အကောင့်အမည် သို့မဟုတ် လျှို့ဝှက်နံပါတ် မှားယွင်းနေပါသည်။',
      );
    }

    const accessToken = this.signToken(user);

    return {
      success: true,
      message: 'အကောင့်ဝင်ရောက်ခြင်း အောင်မြင်ပါပြီ',
      accessToken,
      user: { id: user.id, username: user.username, role: user.role },
    };
  }

  checkUsernameExists(username: string) {
    return this.prisma.user.findUnique({
      where: { username },
    });
  }

  async validateSocialUser(details: {
    email: string;
    username: string;
    providerId: string;
    provider: string;
  }) {
    if (!details.email) {
      throw new UnauthorizedException('Social account မှ email ရရှိမလာပါ။');
    }

    let user = await this.prisma.user.findUnique({
      where: { email: details.email },
    });

    if (!user) {
      const uniqueUsername = await this.generateUniqueUsername(details.username);

      user = await this.prisma.user.create({
        data: {
          username: uniqueUsername,
          email: details.email,
          provider: details.provider,
          providerId: details.providerId,
          role: 'CASHIER',
        },
      });
    } else if (!user.providerId) {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          provider: details.provider,
          providerId: details.providerId,
        },
      });
    }

    const accessToken = this.signToken(user);

    return {
      success: true,
      message: `${details.provider} ဖြင့် အောင်မြင်စွာ ဝင်ရောက်ပြီးပါပြီ`,
      accessToken,
      user: { id: user.id, username: user.username, role: user.role },
    };
  }
}