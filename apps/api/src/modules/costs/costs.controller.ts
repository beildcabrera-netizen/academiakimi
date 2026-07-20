import { Controller, Post, Get, Delete, Body, Param, Query, UseGuards, ValidationPipe } from '@nestjs/common';
import { CostsService } from './costs.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../iam/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/roles.decorator';
import { CreateCostCategoryDto, CreateOperationalCostDto, CostSummaryDto } from './dto/cost.dto';

@Controller('costs')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CostsController {
  constructor(private costsService: CostsService) {}

  @Post('categories')
  @RequirePermissions('costs:create')
  createCategory(@Body(ValidationPipe) dto: CreateCostCategoryDto) {
    return this.costsService.createCategory(dto.name, dto.description);
  }

  @Get('categories')
  @RequirePermissions('costs:read')
  getCategories() {
    return this.costsService.findAllCategories();
  }

  @Post()
  @RequirePermissions('costs:create')
  create(@Body(ValidationPipe) dto: CreateOperationalCostDto) {
    return this.costsService.createCost(dto);
  }

  @Get()
  @RequirePermissions('costs:read')
  findAll(@Query() query: any) {
    return this.costsService.findAll(query);
  }

  @Get('summary')
  @RequirePermissions('costs:read')
  summary(@Query(ValidationPipe) dto: CostSummaryDto) {
    return this.costsService.getSummaryByPeriod(new Date(dto.start), new Date(dto.end));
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
