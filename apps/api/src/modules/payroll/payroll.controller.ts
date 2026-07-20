import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, ValidationPipe, ParseIntPipe, DefaultValuePipe } from '@nestjs/common';
import { PayrollService } from './payroll.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../iam/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/roles.decorator';
import { CalculatePayrollDto, GeneratePayrollDto, CreatePayrollDto, PayrollListDto } from './dto/payroll.dto';

@Controller('payroll')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PayrollController {
  constructor(private payrollService: PayrollService) {}

  @Post('calculate')
  @RequirePermissions('payroll:create')
  calculate(@Body(ValidationPipe) dto: CalculatePayrollDto) {
    return this.payrollService.calculatePayroll(dto.user_id, new Date(dto.period_start), new Date(dto.period_end));
  }

  @Post('generate-and-save')
  @RequirePermissions('payroll:create')
  generateAndSave(@Body(ValidationPipe) dto: GeneratePayrollDto) {
    return this.payrollService.generateAndSavePayroll(dto.user_id, new Date(dto.period_start), new Date(dto.period_end));
  }

  @Post()
  @RequirePermissions('payroll:create')
  create(@Body(ValidationPipe) dto: CreatePayrollDto) {
    return this.payrollService.createPayroll(dto);
  }

  @Get()
  @RequirePermissions('payroll:read')
  findAll(@Query(ValidationPipe) dto: PayrollListDto) {
    // MED-003: Límite máximo de 100 registros por página
    const safeLimit = Math.min(dto.limit, 100);
    return this.payrollService.findAll(dto.page, safeLimit);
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
