import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { UserRole } from '@pos/shared-types';

export class UpdateStaffDto {
  @IsOptional()
  @IsString({ message: 'အမည်သည် စာသား ဖြစ်ရပါမည်။' })
  name?: string;

  @IsOptional()
  @IsEnum(UserRole, {
    message:
      'Role သည် ADMIN, MANAGER, STOCK_KEEPER, CASHIER ထဲမှ တစ်ခု ဖြစ်ရပါမည်။',
  })
  role?: UserRole;

  @IsOptional()
  @IsString({ message: 'Password သည် စာသား ဖြစ်ရပါမည်။' })
  @MinLength(6, { message: 'Password သည် အနည်းဆုံး ၆ လုံး ရှိရပါမည်။' })
  password?: string;

  @IsOptional()
  @IsBoolean({ message: 'isActive သည် boolean တန်ဖိုး ဖြစ်ရပါမည်။' })
  isActive?: boolean;
}
