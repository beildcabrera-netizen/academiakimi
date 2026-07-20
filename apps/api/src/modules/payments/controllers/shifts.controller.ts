import { Controller, Post, Get, Put, Body, Param, UseGuards, ValidationPipe, DefaultValuePipe, ParseIntPipe } from '@nestjs/common';
import { ShiftService } from '../services/shift.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../iam/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { OpenShiftDto, CloseShiftDto, AddMovementDto, ShiftHistoryDto } from '../dto/shift.dto';

@Controller('shifts')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ShiftsController {
  constructor(private shiftService: ShiftService) {}

  @Post('open')
  @RequirePermissions('shifts:create')
  open(@CurrentUser('id') userId: string, @Body(ValidationPipe) dto: OpenShiftDto) {
    return this.shiftService.openShift(userId, dto.opening_amount);
  }

  @Get('active')
  @RequirePermissions('shifts:read')
  getActive() {
    return this.shiftService.getActiveShift();
  }

  @Post(':id/close')
  @RequirePermissions('shifts:update')
  close(@Param('id') id: string, @CurrentUser('id') userId: string, @Body(ValidationPipe) dto: CloseShiftDto) {
    return this.shiftService.closeShift(id, userId, dto.physical_amount, dto.observation);
  }

  @Post(':id/movements')
  @RequirePermissions('shifts:create')
  addMovement(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body(ValidationPipe) dto: AddMovementDto
  ) {
    return this.shiftService.addMovement(id, userId, dto.type, dto.amount, dto.reason);
  }

  @Get()
  @RequirePermissions('shifts:read')
  history(@Query(ValidationPipe) dto: ShiftHistoryDto) {
    // MED-003: Límite máximo de 100 registros por página
    const safeLimit = Math.min(dto.limit, 100);
    return this.shiftService.getShiftHistory(dto.page, safeLimit);
  }
}
