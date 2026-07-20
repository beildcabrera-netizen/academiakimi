import { IsString, IsOptional, IsNumber, IsBoolean, Min, Max, IsDateString } from 'class-validator';

export class EnrollDto {
  @IsString()
  student_id: string;

  @IsString()
  group_id: string;

  @IsString()
  plan_id: string;

  @IsDateString()
  start_date?: string;

  @IsDateString()
  end_date?: string;

  @IsString()
  @IsOptional()
  observation?: string;
}

export class RenewEnrollmentDto {
  @IsString()
  @IsOptional()
  plan_id?: string;
}

export class ChangeGroupDto {
  @IsString()
  group_id: string;
}

export class ChangePlanDto {
  @IsString()
  plan_id: string;
}

export class FreezeEnrollmentDto {
  @IsNumber()
  @Min(1)
  @Max(365)
  days: number;

  @IsString()
  @IsOptional()
  reason?: string;
}

export class CancelEnrollmentDto {
  @IsString()
  @IsOptional()
  reason?: string;
}

export class ReactivateEnrollmentDto {
  @IsString()
  @IsOptional()
  observation?: string;
}
