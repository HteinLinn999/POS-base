import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserRole } from '@pos/shared-types';

export class CreateStaffDto {
  @IsString({ message: 'Username သည် စာသား ဖြစ်ရပါမည်။' })
  @IsNotEmpty({ message: 'Username ထည့်သွင်းရန် လိုအပ်ပါသည်။' })
  @MaxLength(100, { message: 'Username သည် အက္ခရာ ၁၀၀ ထက် မပိုရပါ။' })
  username: string;

  @IsEmail({}, { message: 'မှန်ကန်သော Email လိပ်စာ ထည့်သွင်းပါ။' })
  @IsNotEmpty({ message: 'Email ထည့်သွင်းရန် လိုအပ်ပါသည်။' })
  email: string;

  @IsOptional()
  @IsString({ message: 'Password သည် စာသား ဖြစ်ရပါမည်။' })
  @MinLength(6, { message: 'Password သည် အနည်းဆုံး ၆ လုံး ရှိရပါမည်။' })
  password?: string;

  @IsEnum(UserRole, {
    message:
      'Role သည် SUPER_ADMIN, ADMIN, MANAGER, STOCK_KEEPER, CASHIER ထဲမှ တစ်ခု ဖြစ်ရပါမည်။',
  })
  @IsNotEmpty({ message: 'Role ရွေးချယ်ရန် လိုအပ်ပါသည်။' })
  role: UserRole;

  @IsOptional()
  @IsBoolean({ message: 'isActive သည် boolean ဖြစ်ရပါမည်။' })
  isActive?: boolean;
}
