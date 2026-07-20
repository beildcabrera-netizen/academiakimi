import { IsString, IsOptional, IsNumber, Min, ValidateNested, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

export class PaymentMethodDto {
  @IsString()
  method: string;

  @IsNumber()
  @Min(0.01)
  amount: number;
}

export class ProcessPaymentDto {
  @IsString()
  @IsOptional()
  shift_id?: string;

  @IsString()
  enrollment_id: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PaymentMethodDto)
  methods: PaymentMethodDto[];

  @IsString()
  idempotency_key: string;
}

export class ProcessOverduePaymentDto {
  @IsString()
  enrollment_id: string;

  @IsString()
  @IsOptional()
  shift_id?: string;

  @IsString()
  idempotency_key: string;
}
