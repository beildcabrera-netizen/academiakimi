import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class ShiftService {
  constructor(private prisma: PrismaService) {}

  async openShift(userId: string, openingAmount: number) {
    const existing = await this.prisma.academyShift.findFirst({
      where: { is_closed: false }
    });
    if (existing) throw new ConflictException('Ya existe un turno abierto');

    return this.prisma.academyShift.create({
      data: {
        opened_by: userId,
        opening_amount: openingAmount,
      }
    });
  }

  async getActiveShift() {
    return this.prisma.academyShift.findFirst({
      where: { is_closed: false },
      include: {
        payments: { include: { enrollment: { include: { student: { include: { user: true } }, plan: true } } } },
        movements: true,
      },
      orderBy: { created_at: 'desc' }
    });
  }

  async closeShift(shiftId: string, userId: string, physicalAmount: number) {
    return this.prisma.$transaction(async (tx) => {
      const shift = await tx.academyShift.findUnique({
        where: { id: shiftId },
        include: { payments: true, movements: true }
      });
      if (!shift) throw new NotFoundException('Turno no encontrado');
      if (shift.is_closed) throw new BadRequestException('Turno ya cerrado');

      const totalPayments = shift.payments.reduce((sum, p) => sum + Number(p.final_amount), 0);
      const totalMovements = shift.movements.reduce((sum, m) => {
        return m.type === 'WITHDRAWAL' || m.type === 'EXPENSE' ? sum - Number(m.amount) : sum + Number(m.amount);
      }, 0);
      const expected = Number(shift.opening_amount) + totalPayments + totalMovements;
      const discrepancy = physicalAmount - expected;

      return tx.academyShift.update({
        where: { id: shiftId },
        data: {
          is_closed: true,
          closed_by: userId,
          closed_at: new Date(),
          closing_amount: physicalAmount,
          expected_amount: expected,
          discrepancy,
        }
      });
    });
  }

  async addMovement(shiftId: string, userId: string, type: 'WITHDRAWAL' | 'EXPENSE' | 'ADJUSTMENT', amount: number, reason: string) {
    return this.prisma.shiftMovement.create({
      data: {
        shift_id: shiftId,
        user_id: userId,
        type,
        amount,
        reason,
      }
    });
  }

  async getShiftHistory(page = 1, limit = 20) {
    const [shifts, total] = await Promise.all([
      this.prisma.academyShift.findMany({
        skip: (page - 1) * limit,
        take: limit,
        include: {
          payments: { select: { id: true, final_amount: true } },
          movements: true,
        },
        orderBy: { created_at: 'desc' }
      }),
      this.prisma.academyShift.count()
    ]);
    return { shifts, total, page, totalPages: Math.ceil(total / limit) };
  }
}
