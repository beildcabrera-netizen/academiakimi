import { IsString, IsOptional, MinLength } from 'class-validator';

export class UpsertTemplateDto {
  @IsString()
  code: string;

  @IsString()
  @MinLength(3)
  name: string;

  @IsString()
  @MinLength(10)
  content: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  channel?: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'PUSH';
}

export class DeleteTemplateDto {
  @IsString()
  code: string;
}
