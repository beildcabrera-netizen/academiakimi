import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

const DAY_MAP: Record<string, number> = {
  monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, sunday: 0,
};

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async incomeByPeriod(start: Date, end: Date) {
    const payments = await this.prisma.academyPayment.findMany({
      where: { paid_at: { gte: start, lte: end } },
      include: { enrollment: { include: { plan: true } } }
    });

    const byPlan: Record<string, number> = {};
    let totalDiscount = 0;

    for (const p of payments) {
      const planName = p.enrollment.plan.name;
      byPlan[planName] = (byPlan[planName] || 0) + Number(p.final_amount);
      totalDiscount += Number(p.discount_amount || 0);
    }

    return { total: payments.reduce((s, p) => s + Number(p.final_amount), 0), by_plan: byPlan, total_discount: totalDiscount, count: payments.length };
  }

  async attendanceByGroup(groupId: string, start: Date, end: Date) {
    const enrollments = await this.prisma.academyEnrollment.findMany({
      where: { group_id: groupId, is_active: true },
      include: { student: { include: { user: true } }, group: true }
    });

    const attendances = await this.prisma.academyAttendance.findMany({
      where: {
        enrollment: { group_id: groupId },
        entry_time: { gte: start, lte: end }
      }
    });

    if (enrollments.length === 0) return { group_id: groupId, total_classes: 0, stats: [] };

    const totalClasses = this.countClassDays(start, end, (enrollments[0]?.group?.days || []) as string[]);
    const stats = enrollments.map(e => {
      const studentAttendances = attendances.filter(a => a.enrollment_id === e.id);
      return {
        student: e.student.user.full_name,
        attended: studentAttendances.length,
        expected: totalClasses,
        percentage: totalClasses > 0 ? Math.round((studentAttendances.length / totalClasses) * 100) : 0,
      };
    });

    return { group_id: groupId, total_classes: totalClasses, stats };
  }

  async growthReport() {
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);

    const raw = await this.prisma.$queryRaw<{ month: string; count: bigint }[]>`
      SELECT to_char("created_at", 'YYYY-MM') AS month, COUNT(*)::bigint AS count
      FROM academy_enrollments
      WHERE "created_at" >= ${startDate}
      GROUP BY month
      ORDER BY month ASC
    `;

    const map = new Map(raw.map(r => [r.month, Number(r.count)]));
    const data: { month: string; enrollments: number }[] = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      data.push({ month: d.toLocaleString('default', { month: 'short' }), enrollments: map.get(key) || 0 });
    }
    return data;
  }

  async groupOccupancy() {
    const groups = await this.prisma.academyGroup.findMany({
      where: { is_active: true, deleted_at: null },
      include: { _count: { select: { enrollments: { where: { is_active: true } } } } }
    });
    return groups.map(g => ({
      name: g.name,
      capacity: g.max_capacity,
      occupied: g._count.enrollments,
      percentage: Math.round((g._count.enrollments / g.max_capacity) * 100),
    }));
  }

  private countClassDays(start: Date, end: Date, days: string[]): number {
    let count = 0;
    const curr = new Date(start);
    const targetDays = days.map(d => DAY_MAP[d.toLowerCase()]).filter(d => d !== undefined);
    while (curr <= end) {
      if (targetDays.includes(curr.getDay())) count++;
      curr.setDate(curr.getDate() + 1);
    }
    return count;
  }
}
