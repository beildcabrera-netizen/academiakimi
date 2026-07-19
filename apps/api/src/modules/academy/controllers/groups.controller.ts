import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { GroupService } from '../services/group.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../iam/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/roles.decorator';

@Controller('academy/groups')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class GroupsController {
  constructor(private groupService: GroupService) {}

  @Post('plans')
  @RequirePermissions('academy_plans:create')
  createPlan(@Body() dto: any) {
    return this.groupService.createPlan(dto);
  }

  @Get('plans')
  @RequirePermissions('academy_plans:read')
  findAllPlans() {
    return this.groupService.findAllPlans();
  }

  @Post()
  @RequirePermissions('academy_groups:create')
  createGroup(@Body() dto: any) {
    return this.groupService.createGroup(dto);
  }

  @Get()
  @RequirePermissions('academy_groups:read')
  findAll() {
    return this.groupService.findAllGroups();
  }

  @Get(':id')
  @RequirePermissions('academy_groups:read')
  findOne(@Param('id') id: string) {
    return this.groupService.findOneGroup(id);
  }
}
