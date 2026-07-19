import { IsString, IsEmail, IsOptional, IsBoolean, IsEnum, IsNumber, MinLength } from 'class-validator';
import { PaymentType, PaymentBase } from '@prisma/client';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  full_name: string;

  @IsString()
  ci: string;

  @IsString()
  @IsOptional()
  barcode?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  role_id: string;

  @IsBoolean()
  @IsOptional()
  has_system_access?: boolean = false;

  @IsBoolean()
  @IsOptional()
  has_attendance?: boolean = false;

  @IsEnum(PaymentType)
  @IsOptional()
  payment_type?: PaymentType = PaymentType.NONE;

  @IsEnum(PaymentBase)
  @IsOptional()
  payment_base?: PaymentBase = PaymentBase.HOURS;

  @IsNumber()
  @IsOptional()
  rate_amount?: number;

  @IsNumber()
  @IsOptional()
  fixed_amount?: number;
}
