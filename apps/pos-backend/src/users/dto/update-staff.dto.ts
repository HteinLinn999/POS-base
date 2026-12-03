import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserRole } from '@pos/shared-types';

export class UpdateStaffDto {
  @IsOptional()
  @IsString({ message: 'Username သည် စာသား ဖြစ်ရပါမည်။' })
  @MaxLength(100, { message: 'Username သည် အက္ခရာ ၁၀၀ ထက် မပိုရပါ။' })
  username?: string;

  @IsOptional()
  @IsEmail({}, { message: 'မှန်ကန်သော Email လိပ်စာ ထည့်သွင်းပါ။' })
  email?: string;

  @IsOptional()
  @IsString({ message: 'Password သည် စာသား ဖြစ်ရပါမည်။' })
  @MinLength(6, { message: 'Password သည် အနည်းဆုံး ၆ လုံး ရှိရပါမည်။' })
  password?: string;

  @IsOptional()
  @IsEnum(UserRole, {
    message:
      'Role သည် SUPER_ADMIN, ADMIN, MANAGER, STOCK_KEEPER, CASHIER ထဲမှ တစ်ခု ဖြစ်ရပါမည်။',
  })
  role?: UserRole;

  @IsOptional()
  @IsBoolean({ message: 'isActive သည် boolean ဖြစ်ရပါမည်။' })
  isActive?: boolean;
}