import { Controller, Post, Body, UseGuards, ValidationPipe } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AccessService, ScanResult } from './access.service';
import { ScanDto, ManualAccessDto } from './dto/access.dto';

@Controller('access')
@UseGuards(JwtAuthGuard)
export class AccessController {
  constructor(private accessService: AccessService) {}

  @Post('scan')
  async scan(@Body(ValidationPipe) dto: ScanDto) {
    return this.accessService.processScan(dto.barcode);
  }

  @Post('manual')
  async manual(@Body(ValidationPipe) dto: ManualAccessDto) {
    return this.accessService.manualRegister(dto.userId, dto.action);
  }
}
