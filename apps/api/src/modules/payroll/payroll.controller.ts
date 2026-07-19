import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, ParseIntPipe, DefaultValuePipe } from '@nestjs/common';
import { PayrollService } from './payroll.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../iam/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/roles.decorator';

@Controller('payroll')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PayrollController {
  constructor(private payrollService: PayrollService) {}

  @Post('calculate')
  @RequirePermissions('payroll:create')
  calculate(
    @Body('user_id') userId: string,
    @Body('period_start') start: string,
    @Body('period_end') end: string,
  ) {
    return this.payrollService.calculatePayroll(userId, new Date(start), new Date(end));
  }

  @Post('generate-and-save')
  @RequirePermissions('payroll:create')
  generateAndSave(
    @Body('user_id') userId: string,
    @Body('period_start') start: string,
    @Body('period_end') end: string,
  ) {
    return this.payrollService.generateAndSavePayroll(userId, new Date(start), new Date(end));
  }

  @Post()
  @RequirePermissions('payroll:create')
  create(@Body() dto: any) {
    return this.payrollService.createPayroll(dto);
  }

  @Get()
  @RequirePermissions('payroll:read')
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.payrollService.findAll(page, limit);
  }

  @Put(':id/approve')
  @RequirePermissions('payroll:update')
  approve(@Param('id') id: string) {
    return this.payrollService.approvePayroll(id);
  }

  @Put(':id/pay')
  @RequirePermissions('payroll:update')
  pay(@Param('id') id: string) {
    return this.payrollService.payPayroll(id);
  }
}
