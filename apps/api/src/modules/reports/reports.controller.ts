import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DashboardService } from './services/dashboard.service';
import { ReportsService } from './services/reports.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../iam/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/roles.decorator';

@Controller('reports')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ReportsController {
  constructor(
    private dashboardService: DashboardService,
    private reportsService: ReportsService,
  ) {}

  @Get('dashboard')
  @RequirePermissions('reports:read')
  dashboard() {
    return this.dashboardService.getKPIs();
  }

  @Get('income')
  @RequirePermissions('reports:read')
  income(@Query('start') start: string, @Query('end') end: string) {
    return this.reportsService.incomeByPeriod(new Date(start), new Date(end));
  }

  @Get('growth')
  @RequirePermissions('reports:read')
  growth() {
    return this.reportsService.growthReport();
  }

  @Get('occupancy')
  @RequirePermissions('reports:read')
  occupancy() {
    return this.reportsService.groupOccupancy();
  }
}
