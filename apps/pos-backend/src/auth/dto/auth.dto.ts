import { UserRole } from '../../generated/prisma/client.js';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @MinLength(6)
  password: string;


  @IsEmail()
  @IsOptional()
  email?:string;

  // @IsEnum(UserRole)
  // @IsOptional()
  // role?: UserRole;
}

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
