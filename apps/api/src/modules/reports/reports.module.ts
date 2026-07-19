import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { DashboardService } from './services/dashboard.service';
import { ReportsService } from './services/reports.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ReportsController],
  providers: [DashboardService, ReportsService],
  exports: [DashboardService],
})
export class ReportsModule {}
