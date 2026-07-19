import { Controller, Post, Put, Body, Param, UseGuards } from '@nestjs/common';
import { EnrollmentService } from '../services/enrollment.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../iam/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/roles.decorator';

@Controller('academy/enrollments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class EnrollmentsController {
  constructor(private enrollmentService: EnrollmentService) {}

  @Post()
  @RequirePermissions('academy_enrollments:create')
  enroll(@Body() dto: any) {
    return this.enrollmentService.enroll(dto);
  }

  @Post(':id/renew')
  @RequirePermissions('academy_enrollments:update')
  renew(@Param('id') id: string, @Body('plan_id') planId?: string) {
    return this.enrollmentService.renew(id, planId);
  }

  @Post(':id/change-group')
  @RequirePermissions('academy_enrollments:update')
  changeGroup(@Param('id') id: string, @Body('group_id') groupId: string) {
    return this.enrollmentService.changeGroup(id, groupId);
  }

  @Post(':id/change-plan')
  @RequirePermissions('academy_enrollments:update')
  changePlan(@Param('id') id: string, @Body('plan_id') planId: string) {
    return this.enrollmentService.changePlan(id, planId);
  }

  @Post(':id/freeze')
  @RequirePermissions('academy_enrollments:update')
  freeze(@Param('id') id: string, @Body('days') days: number, @Body('reason') reason?: string) {
    return this.enrollmentService.freeze(id, days, reason);
  }

  @Post(':id/reactivate')
  @RequirePermissions('academy_enrollments:update')
  reactivate(@Param('id') id: string) {
    return this.enrollmentService.reactivate(id);
  }
}
