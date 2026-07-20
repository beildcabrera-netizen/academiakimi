import { IsString, IsEnum } from 'class-validator';

export class ScanDto {
  @IsString()
  barcode: string;
}

export class ManualAccessDto {
  @IsString()
  userId: string;

  @IsEnum(['entry', 'exit'])
  action: 'entry' | 'exit';
}
