import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AccessService, ScanResult } from './access.service';

@Controller('access')
@UseGuards(JwtAuthGuard)
export class AccessController {
  constructor(private accessService: AccessService) {}

  @Post('scan')
  async scan(@Body('barcode') barcode: string) {
    return this.accessService.processScan(barcode);
  }

  @Post('manual')
  async manual(@Body() body: { userId: string; action: 'entry' | 'exit' }) {
    return this.accessService.manualRegister(body.userId, body.action);
  }
}
