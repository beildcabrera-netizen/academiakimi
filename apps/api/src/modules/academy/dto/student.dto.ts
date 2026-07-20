import { IsString, IsEmail, IsOptional, IsBoolean, IsEnum, IsNumber, MinLength, IsDateString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateStudentDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @MinLength(3)
  full_name: string;

  @IsString()
  ci: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  tutor_name?: string;

  @IsString()
  @IsOptional()
  tutor_phone?: string;

  @IsString()
  @IsOptional()
  emergency_contact?: string;

  @IsString()
  @IsOptional()
  emergency_phone?: string;

  @IsDateString()
  @IsOptional()
  birth_date?: string;

  @IsString()
  role_id: string;
}

export class UpdateStudentDto {
  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @MinLength(6)
  @IsOptional()
  password?: string;

  @IsString()
  @MinLength(3)
  @IsOptional()
  full_name?: string;

  @IsString()
  @IsOptional()
  ci?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  tutor_name?: string;

  @IsString()
  @IsOptional()
  tutor_phone?: string;

  @IsString()
  @IsOptional()
  emergency_contact?: string;

  @IsString()
  @IsOptional()
  emergency_phone?: string;

  @IsDateString()
  @IsOptional()
  birth_date?: string;

  @IsBoolean()
  @IsOptional()
  has_system_access?: boolean;

  @IsBoolean()
  @IsOptional()
  has_attendance?: boolean;
}
