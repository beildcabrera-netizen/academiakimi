import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { CostsService } from './costs.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../iam/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/roles.decorator';

@Controller('costs')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CostsController {
  constructor(private costsService: CostsService) {}

  @Post('categories')
  @RequirePermissions('costs:create')
  createCategory(@Body() body: { name: string; description?: string }) {
    return this.costsService.createCategory(body.name, body.description);
  }

  @Get('categories')
  @RequirePermissions('costs:read')
  getCategories() {
    return this.costsService.findAllCategories();
  }

  @Post()
  @RequirePermissions('costs:create')
  create(@Body() body: any) {
    return this.costsService.createCost(body);
  }

  @Get()
  @RequirePermissions('costs:read')
  findAll(@Query() query: any) {
    return this.costsService.findAll(query);
  }

  @Get('summary')
  @RequirePermissions('costs:read')
  summary(@Query('start') start: string, @Query('end') end: string) {
    return this.costsService.getSummaryByPeriod(new Date(start), new Date(end));
  }

  @Delete('categories/:id')
  @RequirePermissions('costs:create')
  deleteCategory(@Param('id') id: string) {
    return this.costsService.deleteCategory(id);
  }

  @Delete(':id')
  @RequirePermissions('costs:create')
  deleteCost(@Param('id') id: string) {
    return this.costsService.deleteCost(id);
  }
}
