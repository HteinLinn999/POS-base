// import {
//   Body,
//   Controller,
//   Get,
//   Post,
//   Req,
//   Res,
//   UseGuards,
// } from '@nestjs/common';
// import { AuthService } from './auth.service.js';
// import { LoginDto, RegisterDto } from './dto/auth.dto.js';
// import { Public } from '../common/decorators/public.decorator.js';
// import { AuthGuard } from '@nestjs/passport';

// @Controller('auth')
// export class AuthController {
//   constructor(private readonly authService: AuthService) {}

//   @Public()
//   @Post('register')
//   async register(@Body() body: RegisterDto) {
//     console.log('Register Request Body:', body);
//     return this.authService.register(body);
//   }

//   @Public()
//   @Post('login')
//   async login(@Body() body: LoginDto) {
//     return this.authService.login(body);
//   }

//   @Public()
//   @Get('google')
//   @UseGuards(AuthGuard('google'))
//   async googleAuth(@Req() req: any) {}

//   @Public()
//   @Get('google/callback')
//   @UseGuards(AuthGuard('google'))
//   async googleAuthRedirect(@Req() req: any, @Res() res: any) {
//     const socialUser = req.user;
//     const result = await this.authService.validateSocialUser({
//       email: socialUser.email,
//       username: socialUser.username,
//       providerId: socialUser.providerId,
//       provider: 'GOOGLE',
//     });

//     // Frontend သို့ JWT Token နှင့် User အချက်အလက်များ Query Params ဖြင့် Redirect လုပ်ခြင်း
//     res.redirect(
//       `http://localhost:5173?token=${result.accessToken}&user=${encodeURIComponent(JSON.stringify(result.user))}`,
//     );
//   }

//   @Public()
//   @Get('github')
//   @UseGuards(AuthGuard('github'))
//   async githubAuth(@Req() req:any) {}

//   @Public()
//   @Get('github/callback')
//   @UseGuards(AuthGuard('github'))
//   async githubAuthRedirect(@Req() req:any, @Res() res:any) {
//     const socialUser = req.user;
//     const result = await this.authService.validateSocialUser({
//       email: socialUser.email,
//       username: socialUser.username,
//       providerId: socialUser.providerId,
//       provider: 'GITHUB',
//     });

//     res.redirect(
//       `http://localhost:5173/login?token=${result.accessToken}&user=${encodeURIComponent(JSON.stringify(result.user))}`,
//     );
//   }
// }

// apps/pos-backend/src/auth/auth.controller.ts
import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import type { Response } from 'express';
import { AuthService } from './auth.service.js';
import { LoginDto, RegisterDto } from './dto/auth.dto.js';
import { Public } from '../common/decorators/public.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth() {
    // Passport redirects to Google consent screen
  }

  @Public()
  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthCallback(@Req() req: any, @Res() res: Response) {
    const socialUser = req.user ?? {};
    const fallbackUsername =
      socialUser.username ||
      socialUser.name ||
      (typeof socialUser.email === 'string'
        ? socialUser.email.split('@')[0]
        : 'google_user');

    const authResult = await this.authService.validateSocialUser({
      email: socialUser.email,
      username: fallbackUsername,
      providerId: socialUser.providerId,
      provider: socialUser.provider || 'GOOGLE',
    });
    
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173';

    const redirectUrl = new URL('/login', frontendUrl);
    redirectUrl.searchParams.set('token', authResult.accessToken);
    redirectUrl.searchParams.set('user', JSON.stringify(authResult.user));

    return res.redirect(redirectUrl.toString());
  }
}
