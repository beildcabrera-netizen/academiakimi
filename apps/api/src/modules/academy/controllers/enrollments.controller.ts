import { Controller, Post, Put, Body, Param, UseGuards, ValidationPipe } from '@nestjs/common';
import { EnrollmentService } from '../services/enrollment.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../iam/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/roles.decorator';
import { EnrollDto, RenewEnrollmentDto, ChangeGroupDto, ChangePlanDto, FreezeEnrollmentDto, CancelEnrollmentDto, ReactivateEnrollmentDto } from '../dto/enrollment.dto';

@Controller('academy/enrollments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class EnrollmentsController {
  constructor(private enrollmentService: EnrollmentService) {}

  @Post()
  @RequirePermissions('academy_enrollments:create')
  enroll(@Body(ValidationPipe) dto: EnrollDto) {
    return this.enrollmentService.enroll(dto);
  }

  @Post(':id/renew')
  @RequirePermissions('academy_enrollments:update')
  renew(@Param('id') id: string, @Body(ValidationPipe) dto: RenewEnrollmentDto) {
    return this.enrollmentService.renew(id, dto.plan_id);
  }

  @Post(':id/change-group')
  @RequirePermissions('academy_enrollments:update')
  changeGroup(@Param('id') id: string, @Body(ValidationPipe) dto: ChangeGroupDto) {
    return this.enrollmentService.changeGroup(id, dto.group_id);
  }

  @Post(':id/change-plan')
  @RequirePermissions('academy_enrollments:update')
  changePlan(@Param('id') id: string, @Body(ValidationPipe) dto: ChangePlanDto) {
    return this.enrollmentService.changePlan(id, dto.plan_id);
  }

  @Post(':id/freeze')
  @RequirePermissions('academy_enrollments:update')
  freeze(@Param('id') id: string, @Body(ValidationPipe) dto: FreezeEnrollmentDto) {
    return this.enrollmentService.freeze(id, dto.days, dto.reason);
  }

  @Post(':id/reactivate')
  @RequirePermissions('academy_enrollments:update')
  reactivate(@Param('id') id: string, @Body(ValidationPipe) dto: ReactivateEnrollmentDto) {
    return this.enrollmentService.reactivate(id, dto.observation);
  }

  @Post(':id/cancel')
  @RequirePermissions('academy_enrollments:update')
  cancel(@Param('id') id: string, @Body(ValidationPipe) dto: CancelEnrollmentDto) {
    return this.enrollmentService.cancel(id, dto.reason);
  }
}
