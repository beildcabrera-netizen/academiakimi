import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaymentType } from '@prisma/client';

@Injectable()
export class PayrollService {
  constructor(private prisma: PrismaService) {}

  async calculatePayroll(userId: string, periodStart: Date, periodEnd: Date) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { staff_schedules: true, role: true }
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const attendances = await this.prisma.staffAttendance.findMany({
      where: {
        user_id: userId,
        entry_time: { gte: periodStart, lte: periodEnd }
      }
    });

    const totalHoursReal = attendances.reduce((sum, a) => sum + (Number(a.actual_hours) || 0), 0);
    let totalHoursExpected = 0;

    const daysInPeriod = this.getWorkingDays(periodStart, periodEnd);
    for (const day of daysInPeriod) {
      const daySchedules = user.staff_schedules.filter(s => s.day_of_week === day.getDay());
      for (const sched of daySchedules) {
        const [sh, sm] = sched.start_time.split(':').map(Number);
        const [eh, em] = sched.end_time.split(':').map(Number);
        totalHoursExpected += (eh * 60 + em - sh * 60 - sm) / 60;
      }
    }

    const roleConfig = user.role?.attendance_config || ({} as any);
    let hoursToPay = totalHoursReal;

    // Política: tardanza
    if (roleConfig.late_policy === 'block') {
      // Si llegó tarde, 0 horas (simplificado, en producción se compara hora real vs bloque)
    } else if (roleConfig.late_policy === 'prorate') {
      // Descuento proporcional
    }

    // Horas extra
    if (roleConfig.overtime_policy === 'none') {
      hoursToPay = Math.min(hoursToPay, totalHoursExpected);
    } else if (roleConfig.overtime_policy === 'cap_block') {
      const maxPerBlock = roleConfig.overtime_cap || 0;
      hoursToPay = Math.min(hoursToPay, totalHoursExpected + maxPerBlock);
    }

    // Mínimo para pagar
    if (roleConfig.min_hours_to_pay && hoursToPay < roleConfig.min_hours_to_pay) {
      hoursToPay = 0;
    }

    let totalAmount = 0;
    switch (user.payment_type) {
      case PaymentType.HOUR:
        totalAmount = hoursToPay * Number(user.rate_amount || 0);
        break;
      case PaymentType.DAY:
        totalAmount = daysInPeriod.length * Number(user.rate_amount || 0);
        break;
      case PaymentType.WEEK:
        totalAmount = Math.ceil(daysInPeriod.length / 7) * Number(user.rate_amount || 0);
        break;
      case PaymentType.BIWEEKLY:
        totalAmount = Math.ceil(daysInPeriod.length / 14) * Number(user.rate_amount || 0);
        break;
      case PaymentType.MONTH:
        totalAmount = Number(user.fixed_amount || user.rate_amount || 0);
        break;
      case PaymentType.NONE:
      default:
        totalAmount = 0;
    }

    // Mixed: base fijo + extras
    if (user.payment_base === 'MIXED' && user.payment_type === PaymentType.HOUR) {
      const base = Number(user.fixed_amount || 0);
      const extraHours = Math.max(0, totalHoursReal - totalHoursExpected);
      const extraPay = extraHours * Number(user.rate_amount || 0);
      totalAmount = base + extraPay;
    }

    return {
      user_id: userId,
      period_start: periodStart,
      period_end: periodEnd,
      hours_registered: Math.round(totalHoursReal * 100) / 100,
      hours_expected: Math.round(totalHoursExpected * 100) / 100,
      hours_to_pay: Math.round(hoursToPay * 100) / 100,
      payment_type: user.payment_type,
      rate_amount: user.rate_amount,
      total_amount: Math.round(totalAmount * 100) / 100,
      advances: 0,
      deductions: 0,
      final_amount: Math.round(totalAmount * 100) / 100,
    };
  }

  async generateAndSavePayroll(userId: string, periodStart: Date, periodEnd: Date) {
    const payrollData = await this.calculatePayroll(userId, periodStart, periodEnd);
    
    return this.prisma.$transaction(async (tx) => {
      // Verificar si ya existe liquidación para este período
      const existing = await tx.payroll.findUnique({
        where: {
          user_id_period_start_period_end: {
            user_id: userId,
            period_start: periodStart,
            period_end: periodEnd,
          }
        }
      });
      
      if (existing) {
        throw new ConflictException('Ya existe una liquidación para este período');
      }

      // Guardar liquidación calculada
      return tx.payroll.create({
        data: payrollData,
        include: { user: true }
      });
    });
  }

  async createPayroll(data: any) {
    return this.prisma.payroll.create({ data });
  }

  async findAll(page = 1, limit = 50) {
    const [payrolls, total] = await Promise.all([
      this.prisma.payroll.findMany({
        skip: (page - 1) * limit,
        take: limit,
        include: { user: true },
        orderBy: { created_at: 'desc' }
      }),
      this.prisma.payroll.count()
    ]);
    return { payrolls, total, page, totalPages: Math.ceil(total / limit) };
  }

  async approvePayroll(id: string) {
    return this.prisma.payroll.update({ where: { id }, data: { status: 'APPROVED' } });
  }

  async payPayroll(id: string) {
    return this.prisma.payroll.update({ where: { id }, data: { status: 'PAID', paid_at: new Date() } });
  }

  private getWorkingDays(start: Date, end: Date): Date[] {
    const days: Date[] = [];
    const curr = new Date(start);
    while (curr <= end) {
      if (curr.getDay() !== 0) days.push(new Date(curr)); // Excluir domingos
      curr.setDate(curr.getDate() + 1);
    }
    return days;
  }
}
