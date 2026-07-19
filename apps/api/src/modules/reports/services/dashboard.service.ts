import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getKPIs() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now); startOfWeek.setDate(now.getDate() - now.getDay());

    const [
      activeStudents,
      todayAttendance,
      overdueCount,
      monthlyRevenue,
      activeCosts,
      peopleInside,
      weeklyBirthdays,
      upcomingExpirations,
    ] = await Promise.all([
      this.prisma.academyEnrollment.count({ where: { is_active: true, is_frozen: false } }),
      
      this.prisma.academyAttendance.count({
        where: {
          entry_time: {
            gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
            lt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
          },
        }
      }),

      this.prisma.academyEnrollment.count({
        where: { is_active: true, end_date: { lt: now } }
      }),

      this.prisma.academyPayment.aggregate({
        where: { paid_at: { gte: startOfMonth } },
        _sum: { final_amount: true }
      }),

      this.prisma.operationalCost.aggregate({
        where: { date: { gte: startOfMonth } },
        _sum: { amount: true }
      }),

      this.prisma.accessLog.count({
        where: {
          action: 'ENTRY',
          scanned_at: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
          user_id: {
            notIn: (
              await this.prisma.accessLog.findMany({
                where: { action: 'EXIT', scanned_at: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) } },
                select: { user_id: true }
              })
            ).map(l => l.user_id)
          }
        }
      }),

      this.getWeeklyBirthdays(),

      this.prisma.academyEnrollment.findMany({
        where: {
          is_active: true,
          end_date: { gte: now, lte: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000) }
        },
        include: { student: { include: { user: true } }, group: true }
      }),
    ]);

    const revenue = Number(monthlyRevenue._sum.final_amount || 0);
    const costs = Number(activeCosts._sum.amount || 0);

    return {
      active_students: activeStudents,
      attendance_rate: activeStudents > 0 ? Math.round((todayAttendance / activeStudents) * 100) : 0,
      overdue_count: overdueCount,
      monthly_revenue: revenue,
      monthly_costs: costs,
      net_profit: revenue - costs,
      people_inside: peopleInside,
      weekly_birthdays: weeklyBirthdays,
      upcoming_expirations: upcomingExpirations,
    };
  }

  private async getWeeklyBirthdays() {
    const now = new Date();
    const students = await this.prisma.academyStudent.findMany({
      where: { deleted_at: null, birth_date: { not: null } },
      include: { user: true, enrollments: { where: { is_active: true }, include: { group: true } } }
    });

    return students
      .map(s => {
        const bd = new Date(s.birth_date!);
        const thisYearBd = new Date(now.getFullYear(), bd.getMonth(), bd.getDate());
        const diff = Math.ceil((thisYearBd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return { ...s, days_until: diff, age: now.getFullYear() - bd.getFullYear() };
      })
      .filter(s => s.days_until >= 0 && s.days_until <= 7)
      .sort((a, b) => a.days_until - b.days_until);
  }
}
