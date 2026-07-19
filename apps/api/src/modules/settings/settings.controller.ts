import { Controller, Get, Post, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../iam/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/roles.decorator';

@Controller('settings')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class SettingsController {
  constructor(private settingsService: SettingsService) {}

  @Get('templates')
  @RequirePermissions('settings:read')
  getTemplates() {
    return this.settingsService.getTemplates();
  }

  @Post('templates')
  @RequirePermissions('settings:update')
  upsertTemplate(@Body() body: any) {
    return this.settingsService.upsertTemplate(body);
  }

  @Delete('templates/:code')
  @RequirePermissions('settings:update')
  deleteTemplate(@Param('code') code: string) {
    return this.settingsService.deleteTemplate(code);
  }
}
