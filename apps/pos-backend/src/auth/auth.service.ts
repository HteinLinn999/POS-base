import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RegisterDto, LoginDto } from './dto/auth.dto.js';
import { UsersService } from '../users/users.service.js';
import { UserRole } from '@pos/shared-types';
import { isAscii } from 'buffer';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  private signToken(user: {
    id: string | number;
    username: string;
    role: string;
  }) {
    const payload = { sub: user.id, username: user.username, role: user.role };
    return this.jwtService.sign(payload);
  }

  private async generateUniqueUsername(baseUsername: string): Promise<string> {
    const cleanBase =
      (baseUsername || 'user')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9._-]/g, '_') || 'user';

    let candidate = cleanBase;
    let counter = 1;

    // while (await this.checkUsernameExists(candidate)) {
    while (await this.usersService.findByUsername(candidate)) {
      candidate = `${cleanBase}_${counter}`;
      counter += 1;
    }

    return candidate;
  }

  async register(registerDto: RegisterDto) {
    const { username, email, password } = registerDto;
    const normalizedUsername = username.trim().toLowerCase();

    const normalizedEmail = email?.trim().toLowerCase() || null;

    // const existingUser = await this.checkUsernameExists(normalizedUsername);
    const existingUser =
      await this.usersService.findByUsername(normalizedUsername);

    if (existingUser) {
      throw new BadRequestException(
        'ဤအမည်ဖြင့် အကောင့်ရှိနှင့်ပြီးသား ဖြစ်ပါသည်။',
      );
    }

    if (normalizedEmail) {
      const existingEmail =
        await this.usersService.findByEmail(normalizedEmail);
      if (existingEmail) {
        throw new BadRequestException(
          'ဤ Email ဖြင့် အကောင့်ရှိနှင့်ပြီးသား ဖြစ်ပါသည်။',
        );
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: {
        username: normalizedUsername,
        // email: email?.trim().toLowerCase() || null,
        email: normalizedEmail,
        password: hashedPassword,
        role: UserRole.CASHIER,
        provider: 'LOCAL',
        isActive: true,
      },
    });

    const accessToken = this.signToken(user);
    const safeUser = {
      id: user.id,
      username: user.username,
      role: user.role,
      isActive: user.isActive,
    };

    return {
      success: true,
      message: 'အကောင့်အသစ် ဖန်တီးခြင်း အောင်မြင်ပါပြီ',
      accessToken,
      user: safeUser,
    };
  }

  async login(loginDto: LoginDto) {
    console.log('logindto :',{loginDto})
    const rawLoginDto = loginDto as LoginDto & {
      email?: string;
      identifier?: string;
    };
    const normalizedIdentifier = (
      rawLoginDto.username ??
      rawLoginDto.email ??
      rawLoginDto.identifier ??
      ''
    )
      .trim()
      .toLowerCase();

    if (!normalizedIdentifier || !loginDto.password) {
      throw new UnauthorizedException(
        'အကောင့်အမည် သို့မဟုတ် လျှို့ဝှက်နံပါတ် မှားယွင်းနေပါသည်။',
      );
    }

    let user = await this.usersService.findByUsername(normalizedIdentifier);
    console.log('user :',{user})
    if (!user && normalizedIdentifier.includes('@')) {
      user = await this.usersService.findByEmail(normalizedIdentifier);
    }

    console.log({ user });

    if (!user || !user.password) {
      throw new UnauthorizedException(
        'အကောင့်အမည် သို့မဟုတ် လျှို့ဝှက်နံပါတ် မှားယွင်းနေပါသည်။',
      );
    }

    if (user.isActive === false) {
      throw new ForbiddenException(
        'ဤအကောင့်ကို ယာယီပိတ်ထားပါသည်။ စီမံခန့်ခွဲသူကို ဆက်သွယ်ပါ။',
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
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    };
  }

  // checkUsernameExists(username: string) {
  //   return this.prisma.user.findUnique({
  //     where: { username },
  //   });
  // }

  async validateSocialUser(details: {
    email: string;
    username: string;
    providerId: string;
    provider: string;
  }) {
    const normalizedEmail = details.email?.trim().toLowerCase();
    if (!normalizedEmail) {
      throw new UnauthorizedException('Social account မှ email ရရှိမလာပါ။');
    }

    let user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      const uniqueUsername = await this.generateUniqueUsername(
        details.username,
      );

      user = await this.prisma.user.create({
        data: {
          username: uniqueUsername,
          email: normalizedEmail,
          provider: details.provider,
          providerId: details.providerId,
          role: UserRole.CASHIER,
          isActive: true,
        },
      });
    } else {
      if (user.isActive === false) {
        throw new ForbiddenException(
          'ဤအကောင့်ကို ယာယီပိတ်ထားပါသည်။ စီမံခန့်ခွဲသူကို ဆက်သွယ်ပါ။',
        );
      }

      if (!user.providerId) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: {
            provider: details.provider,
            providerId: details.providerId,
          },
        });
      }
    }

    const accessToken = this.signToken(user);

    return {
      success: true,
      message: `${details.provider} ဖြင့် အောင်မြင်စွာ ဝင်ရောက်ပြီးပါပြီ`,
      accessToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    };
  }
}
