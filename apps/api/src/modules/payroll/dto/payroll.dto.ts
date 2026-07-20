import { IsString, IsDateString, IsOptional, IsNumber, Min, Max } from 'class-validator';

export class CalculatePayrollDto {
  @IsString()
  user_id: string;

  @IsDateString()
  period_start: string;

  @IsDateString()
  period_end: string;
}

export class GeneratePayrollDto {
  @IsString()
  user_id: string;

  @IsDateString()
  period_start: string;

  @IsDateString()
  period_end: string;
}

export class CreatePayrollDto {
  @IsString()
  user_id: string;

  @IsNumber()
  @Min(0)
  base_amount: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  extra_hours_amount?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  bonuses?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  deductions?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  advances?: number;

  @IsString()
  @IsOptional()
  observation?: string;
}

export class PayrollListDto {
  @IsOptional()
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 50;
}
