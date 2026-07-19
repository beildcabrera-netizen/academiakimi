import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class GroupService {
  constructor(private prisma: PrismaService) {}

  async createPlan(data: { name: string; type: 'REGULAR' | 'SPECIAL'; price: number; duration_days: number; description?: string }) {
    return this.prisma.academyPlan.create({ data });
  }

  async findAllPlans() {
    return this.prisma.academyPlan.findMany({ where: { is_active: true }, orderBy: { created_at: 'desc' } });
  }

  async createGroup(data: {
    name: string; level: string; schedule_start: string; schedule_end: string;
    days: string[]; max_capacity: number; tolerance_minutes?: number;
    plan_id: string; teacher_id?: string;
  }) {
    const { plan_id, teacher_id, ...rest } = data;
    return this.prisma.academyGroup.create({
      data: {
        ...rest,
        plan: { connect: { id: plan_id } },
        teacher: teacher_id ? { connect: { id: teacher_id } } : undefined,
      },
      include: { plan: true, teacher: true }
    });
  }

  async findAllGroups() {
    const groups = await this.prisma.academyGroup.findMany({
      where: { is_active: true, deleted_at: null },
      include: { plan: true, teacher: true, _count: { select: { enrollments: { where: { is_active: true } } } } },
      orderBy: { created_at: 'desc' }
    });

    return groups.map(g => ({
      ...g,
      occupancy_percentage: Math.round((g._count.enrollments / g.max_capacity) * 100),
      is_full: g._count.enrollments >= g.max_capacity,
    }));
  }

  async findOneGroup(id: string) {
    const group = await this.prisma.academyGroup.findUnique({
      where: { id },
      include: {
        plan: true,
        teacher: true,
        enrollments: {
          where: { is_active: true },
          include: { student: { include: { user: true } } }
        }
      }
    });
    if (!group) throw new NotFoundException('Grupo no encontrado');
    return group;
  }
}
