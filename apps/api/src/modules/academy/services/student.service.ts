import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { PasswordService } from '../../iam/services/password.service';

@Injectable()
export class StudentService {
  constructor(
    private prisma: PrismaService,
    private passwordService: PasswordService,
  ) {}

  async createStudent(data: {
    email: string; password: string; full_name: string; ci: string;
    phone?: string; tutor_name?: string; tutor_phone?: string;
    emergency_contact?: string; emergency_phone?: string; birth_date?: Date;
    role_id: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      // Crear usuario
      const user = await tx.user.create({
        data: {
          email: data.email,
          password: await this.passwordService.hash(data.password),
          full_name: data.full_name,
          ci: data.ci,
          barcode: `ACAD-${Date.now().toString(36).toUpperCase()}`,
          phone: data.phone,
          role: { connect: { id: data.role_id } },
          has_system_access: false,
          has_attendance: true,
        }
      });

      // Crear perfil de estudiante
      const student = await tx.academyStudent.create({
        data: {
          user_id: user.id,
          tutor_name: data.tutor_name,
          tutor_phone: data.tutor_phone,
          emergency_contact: data.emergency_contact,
          emergency_phone: data.emergency_phone,
          birth_date: data.birth_date,
        },
        include: { user: true }
      });

      return student;
    });
  }

  async findAll(params: { search?: string; page?: number; limit?: number; status?: string }) {
    const { search, page = 1, limit = 50, status } = params;
    const where: any = { deleted_at: null };
    
    if (search) {
      where.user = {
        OR: [
          { full_name: { contains: search, mode: 'insensitive' } },
          { ci: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
        ],
        deleted_at: null,
      };
    }

    if (status === 'active') {
      where.enrollments = { some: { is_active: true } };
    } else if (status === 'inactive') {
      where.enrollments = { none: { is_active: true } };
    }

    const [students, total] = await Promise.all([
      this.prisma.academyStudent.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: true,
          enrollments: {
            where: { is_active: true },
            include: { group: true, plan: true },
            take: 1,
          }
        },
        orderBy: { created_at: 'desc' }
      }),
      this.prisma.academyStudent.count({ where })
    ]);

    return { students, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const student = await this.prisma.academyStudent.findUnique({
      where: { id },
      include: {
        user: true,
        enrollments: {
          include: { group: true, plan: true, payments: { orderBy: { paid_at: 'desc' }, take: 10 } },
          orderBy: { created_at: 'desc' }
        }
      }
    });
    if (!student) throw new NotFoundException('Alumno no encontrado');
    return student;
  }

  async getAccountStatus(studentId: string) {
    const enrollments = await this.prisma.academyEnrollment.findMany({
      where: { student_id: studentId },
      include: {
        plan: true,
        group: true,
        payments: true,
      }
    });

    let totalPaid = 0;
    let totalDue = 0;
    const history: any[] = [];

    for (const enr of enrollments) {
      const planCost = enr.plan.price;
      const paid = enr.payments.reduce((sum, p) => sum + Number(p.final_amount), 0);
      totalPaid += paid;
      totalDue += Number(planCost);
      
      history.push({
        enrollment_id: enr.id,
        plan: enr.plan.name,
        group: enr.group.name,
        start_date: enr.start_date,
        end_date: enr.end_date,
        is_active: enr.is_active,
        is_frozen: enr.is_frozen,
        plan_cost: planCost,
        total_paid: paid,
        balance: Number(planCost) - paid,
        payments: enr.payments,
      });
    }

    return { total_paid: totalPaid, total_due: totalDue, balance: totalDue - totalPaid, history };
  }

  async update(id: string, data: any) {
    const student = await this.prisma.academyStudent.findUnique({ where: { id } });
    if (!student) throw new NotFoundException('Alumno no encontrado');

    const { userData, studentData } = data;
    
    return this.prisma.$transaction(async (tx) => {
      if (userData) {
        await tx.user.update({ where: { id: student.user_id }, data: userData });
      }
      return tx.academyStudent.update({
        where: { id },
        data: studentData,
        include: { user: true }
      });
    });
  }
}
