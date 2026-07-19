import { IsString, IsBoolean, IsOptional, IsJSON } from 'class-validator';

export class CreateRoleDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsBoolean()
  @IsOptional()
  has_system_access?: boolean = false;

  @IsBoolean()
  @IsOptional()
  has_attendance?: boolean = false;

  @IsOptional()
  attendance_config?: Record<string, any>;

  @IsOptional()
  permissions?: Record<string, string[]>;
}
