import { Controller, Post, Get, Put, Body, Param, UseGuards } from '@nestjs/common';
import { ShiftService } from '../services/shift.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../iam/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@Controller('shifts')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ShiftsController {
  constructor(private shiftService: ShiftService) {}

  @Post('open')
  @RequirePermissions('shifts:create')
  open(@CurrentUser('id') userId: string, @Body('opening_amount') amount: number) {
    return this.shiftService.openShift(userId, amount);
  }

  @Get('active')
  @RequirePermissions('shifts:read')
  getActive() {
    return this.shiftService.getActiveShift();
  }

  @Post(':id/close')
  @RequirePermissions('shifts:update')
  close(@Param('id') id: string, @CurrentUser('id') userId: string, @Body('physical_amount') amount: number) {
    return this.shiftService.closeShift(id, userId, amount);
  }

  @Post(':id/movements')
  @RequirePermissions('shifts:create')
  addMovement(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() body: { type: 'WITHDRAWAL' | 'EXPENSE' | 'ADJUSTMENT'; amount: number; reason: string }
  ) {
    return this.shiftService.addMovement(id, userId, body.type, body.amount, body.reason);
  }

  @Get()
  @RequirePermissions('shifts:read')
  history(@Body() body: { page?: number; limit?: number }) {
    return this.shiftService.getShiftHistory(body.page, body.limit);
  }
}
