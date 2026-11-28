import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error(
    'FATAL ERROR: JWT_SECRET environment variable is not defined.',
  );
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'YOUR_SUPER_SECRET_KEY', // 👈 သင့်ရဲ့ .env ထဲက secret နဲ့ တူရပါမယ်
    });
  }

  async validate(payload: any) {
    // ဤနေရာတွင် token ထဲမှ data များကို ယူ၍ request.user သို့ ပေးပို့သည်
    return { id: payload.sub, username: payload.username, role: payload.role };
  }
}
