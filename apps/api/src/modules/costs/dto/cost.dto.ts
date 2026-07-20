import { IsString, IsOptional, IsNumber, Min, IsDateString } from 'class-validator';

export class CreateCostCategoryDto {
  @IsString()
  @Min(3)
  name: string;

  @IsString()
  @IsOptional()
  description?: string;
}

export class CreateOperationalCostDto {
  @IsString()
  category_id: string;

  @IsString()
  @Min(3)
  description: string;

  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsDateString()
  date: string;

  @IsString()
  @IsOptional()
  receipt_number?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class CostSummaryDto {
  @IsDateString()
  start: string;

  @IsDateString()
  end: string;
}
