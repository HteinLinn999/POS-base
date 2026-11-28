import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { LoginDto, RegisterDto } from './dto/auth.dto.js';
import { Public } from '../common/decorators/public.decorator.js';
import { AuthGuard } from '@nestjs/passport';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  async register(@Body() body: RegisterDto) {
    console.log('Register Request Body:', body);
    return this.authService.register(body);
  }

  @Public()
  @Post('login')
  async login(@Body() body: LoginDto) {
    return this.authService.login(body);
  }

  @Public()
  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth(@Req() req: any) {}

  @Public()
  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req: any, @Res() res: any) {
    const socialUser = req.user;
    const result = await this.authService.validateSocialUser({
      email: socialUser.email,
      username: socialUser.username,
      providerId: socialUser.providerId,
      provider: 'GOOGLE',
    });

    // Frontend သို့ JWT Token နှင့် User အချက်အလက်များ Query Params ဖြင့် Redirect လုပ်ခြင်း
    res.redirect(
      `http://localhost:5173?token=${result.accessToken}&user=${encodeURIComponent(JSON.stringify(result.user))}`,
    );
  }

  @Public()
  @Get('github')
  @UseGuards(AuthGuard('github'))
  async githubAuth(@Req() req:any) {}

  @Public()
  @Get('github/callback')
  @UseGuards(AuthGuard('github'))
  async githubAuthRedirect(@Req() req:any, @Res() res:any) {
    const socialUser = req.user;
    const result = await this.authService.validateSocialUser({
      email: socialUser.email,
      username: socialUser.username,
      providerId: socialUser.providerId,
      provider: 'GITHUB',
    });

    res.redirect(
      `http://localhost:5173/login?token=${result.accessToken}&user=${encodeURIComponent(JSON.stringify(result.user))}`,
    );
  }
}
