import { Module } from '@nestjs/common';
import { StudentsController } from './controllers/students.controller';
import { GroupsController } from './controllers/groups.controller';
import { EnrollmentsController } from './controllers/enrollments.controller';
import { StudentService } from './services/student.service';
import { GroupService } from './services/group.service';
import { EnrollmentService } from './services/enrollment.service';
import { AcademyAttendanceService } from './services/attendance.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { IamModule } from '../iam/iam.module';

@Module({
  imports: [PrismaModule, IamModule],
  controllers: [StudentsController, GroupsController, EnrollmentsController],
  providers: [StudentService, GroupService, EnrollmentService, AcademyAttendanceService],
  exports: [StudentService, EnrollmentService],
})
export class AcademyModule {}
