import { IsNumber, Min, IsString, IsEnum, IsOptional, Max } from 'class-validator';

export class OpenShiftDto {
  @IsNumber()
  @Min(0)
  opening_amount: number;
}

export class CloseShiftDto {
  @IsNumber()
  @Min(0)
  physical_amount: number;

  @IsString()
  @IsOptional()
  observation?: string;
}

export class AddMovementDto {
  @IsEnum(['WITHDRAWAL', 'EXPENSE', 'ADJUSTMENT'])
  type: 'WITHDRAWAL' | 'EXPENSE' | 'ADJUSTMENT';

  @IsNumber()
  amount: number;

  @IsString()
  @Min(3)
  reason: string;
}

export class ShiftHistoryDto {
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
