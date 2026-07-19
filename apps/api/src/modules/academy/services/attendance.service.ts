import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class AcademyAttendanceService {
  constructor(private prisma: PrismaService) {}

  async getDailyAttendance(groupId: string, date: Date) {
    const startOfDay = new Date(date); startOfDay.setHours(0,0,0,0);
    const endOfDay = new Date(date); endOfDay.setHours(23,59,59,999);

    const enrollments = await this.prisma.academyEnrollment.findMany({
      where: { group_id: groupId, is_active: true },
      include: { student: { include: { user: true } } }
    });

    const attendances = await this.prisma.academyAttendance.findMany({
      where: {
        enrollment: { group_id: groupId },
        entry_time: { gte: startOfDay, lte: endOfDay }
      }
    });

    const attendanceMap = new Map(attendances.map(a => [a.enrollment_id, a]));

    return enrollments.map(enr => ({
      enrollment_id: enr.id,
      student: enr.student,
      attended: attendanceMap.has(enr.id),
      attendance: attendanceMap.get(enr.id) || null,
    }));
  }

  async getStudentAttendanceHistory(enrollmentId: string) {
    return this.prisma.academyAttendance.findMany({
      where: { enrollment_id: enrollmentId },
      orderBy: { entry_time: 'desc' }
    });
  }

  async checkConsecutiveAbsences(enrollmentId: string) {
    const attendances = await this.prisma.academyAttendance.findMany({
      where: { enrollment_id: enrollmentId },
      orderBy: { entry_time: 'desc' },
      take: 10
    });

    // Simplificación: contar faltas basado en clases esperadas vs asistencias recientes
    // En producción se calcularía por días de clase configurados
    const enrollment = await this.prisma.academyEnrollment.findUnique({
      where: { id: enrollmentId },
      include: { group: true }
    });

    return { enrollment, alert: attendances.length === 0 }; // Simplificado
  }
}
