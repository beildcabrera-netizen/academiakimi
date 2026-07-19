import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CostsService {
  constructor(private prisma: PrismaService) {}

  async createCategory(name: string, description?: string) {
    return this.prisma.costCategory.create({ data: { name, description } });
  }

  async findAllCategories() {
    return this.prisma.costCategory.findMany({ where: { is_active: true } });
  }

  async deleteCategory(id: string) {
    return this.prisma.costCategory.update({ where: { id }, data: { is_active: false } });
  }

  async deleteCost(id: string) {
    return this.prisma.operationalCost.delete({ where: { id } });
  }

  async createCost(data: { category_id: string; amount: number; description: string; date: Date; responsible?: string }) {
    return this.prisma.operationalCost.create({ data });
  }

  async findAll(params: { category_id?: string; startDate?: Date; endDate?: Date; page?: number; limit?: number }) {
    const where: any = {};
    if (params.category_id) where.category_id = params.category_id;
    if (params.startDate || params.endDate) {
      where.date = {};
      if (params.startDate) where.date.gte = params.startDate;
      if (params.endDate) where.date.lte = params.endDate;
    }

    const [costs, total] = await Promise.all([
      this.prisma.operationalCost.findMany({
        where,
        skip: ((params.page || 1) - 1) * (params.limit || 50),
        take: params.limit || 50,
        include: { category: true },
        orderBy: { date: 'desc' }
      }),
      this.prisma.operationalCost.count({ where })
    ]);

    return { costs, total };
  }

  async getSummaryByPeriod(startDate: Date, endDate: Date) {
    const costs = await this.prisma.operationalCost.groupBy({
      by: ['category_id'],
      where: { date: { gte: startDate, lte: endDate } },
      _sum: { amount: true },
    });

    const categories = await this.prisma.costCategory.findMany();
    return costs.map(c => ({
      category: categories.find(cat => cat.id === c.category_id)?.name || 'Desconocido',
      total: c._sum.amount,
    }));
  }
}
