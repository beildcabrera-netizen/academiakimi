import { IsString, IsEmail, IsOptional, IsBoolean, IsEnum, IsNumber, MinLength } from 'class-validator';
import { PaymentType, PaymentBase } from '@prisma/client';

export class UpdateUserDto {
  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @MinLength(6)
  @IsOptional()
  password?: string;

  @IsString()
  @IsOptional()
  full_name?: string;

  @IsString()
  @IsOptional()
  ci?: string;

  @IsString()
  @IsOptional()
  barcode?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  role_id?: string;

  @IsBoolean()
  @IsOptional()
  has_system_access?: boolean;

  @IsBoolean()
  @IsOptional()
  has_attendance?: boolean;

  @IsEnum(PaymentType)
  @IsOptional()
  payment_type?: PaymentType;

  @IsEnum(PaymentBase)
  @IsOptional()
  payment_base?: PaymentBase;

  @IsNumber()
  @IsOptional()
  rate_amount?: number;

  @IsNumber()
  @IsOptional()
  fixed_amount?: number;
}
