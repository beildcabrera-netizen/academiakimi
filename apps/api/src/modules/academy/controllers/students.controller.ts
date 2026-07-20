import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, ParseIntPipe, DefaultValuePipe, ValidationPipe } from '@nestjs/common';
import { StudentService } from '../services/student.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../iam/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/roles.decorator';
import { CreateStudentDto, UpdateStudentDto } from '../dto/student.dto';

@Controller('academy/students')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class StudentsController {
  constructor(private studentService: StudentService) {}

  @Post()
  @RequirePermissions('academy_students:create')
  create(@Body(ValidationPipe) dto: CreateStudentDto) {
    return this.studentService.createStudent(dto);
  }

  @Get()
  @RequirePermissions('academy_students:read')
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    // MED-003: Límite máximo de 100 registros por página
    const safeLimit = Math.min(limit, 100);
    return this.studentService.findAll({ search, page, limit: safeLimit, status });
  }

  @Get(':id')
  @RequirePermissions('academy_students:read')
  findOne(@Param('id') id: string) {
    return this.studentService.findOne(id);
  }

  @Get(':id/account')
  @RequirePermissions('academy_students:read')
  accountStatus(@Param('id') id: string) {
    return this.studentService.getAccountStatus(id);
  }

  @Put(':id')
  @RequirePermissions('academy_students:update')
  update(@Param('id') id: string, @Body(ValidationPipe) dto: UpdateStudentDto) {
    return this.studentService.update(id, dto);
  }
}
