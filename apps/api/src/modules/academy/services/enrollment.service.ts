import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { DiscountContext, AntiquityDiscountStrategy } from '../strategies/discount.strategy';

@Injectable()
export class EnrollmentService {
  constructor(private prisma: PrismaService) {}

  async cancel(enrollmentId: string, reason?: string) {
    return this.prisma.$transaction(async (tx) => {
      const enrollment = await tx.academyEnrollment.findUnique({
        where: { id: enrollmentId },
        include: { student: true, payments: { orderBy: { paid_at: 'desc' }, take: 1 } }
      });
      if (!enrollment) throw new NotFoundException('Inscripción no encontrada');
      if (!enrollment.is_active) throw new BadRequestException('La inscripción ya está inactiva');

      // Desactivar inscripción
      const updated = await tx.academyEnrollment.update({
        where: { id: enrollmentId },
        data: { 
          is_active: false,
          notes: reason ? `Cancelada: ${reason}` : 'Cancelada sin motivo especificado'
        },
        include: { student: { include: { user: true } }, group: true, plan: true }
      });

      // Registrar en auditoría (opcional, si hay AuditLog disponible)
      // await tx.auditLog.create({...});

      return { enrollment: updated, message: 'Inscripción cancelada exitosamente' };
    });
  }

  async renew(enrollmentId: string, newPlanId?: string) {
    return this.prisma.$transaction(async (tx) => {
      const enrollment = await tx.academyEnrollment.findUnique({
        where: { id: enrollmentId },
        include: { plan: true, group: true, student: true }
      });
      if (!enrollment) throw new NotFoundException('Inscripción no encontrada');

      // Determinar plan a usar
      const planId = newPlanId || enrollment.plan_id;
      const plan = await tx.academyPlan.findUnique({ where: { id: planId } });
      if (!plan) throw new NotFoundException('Plan no encontrado');

      // Calcular nueva fecha de vencimiento desde HOY (no desde el vencimiento anterior)
      const now = new Date();
      const newEndDate = new Date(now);
      newEndDate.setDate(newEndDate.getDate() + plan.duration_days);

      // Registrar cambio de plan si aplica
      if (newPlanId && newPlanId !== enrollment.plan_id) {
        await tx.planChange.create({
          data: {
            enrollment_id: enrollmentId,
            old_plan_id: enrollment.plan_id,
            new_plan_id: newPlanId,
            reason: 'Renovación con cambio de plan',
          }
        });
      }

      // Actualizar inscripción: extender fecha y resetear congelamiento
      const updated = await tx.academyEnrollment.update({
        where: { id: enrollmentId },
        data: {
          plan_id: planId,
          end_date: newEndDate,
          is_frozen: false,
          frozen_until: null,
          frozen_days_used: 0,
        },
        include: { 
          student: { include: { user: true } }, 
          group: true, 
          plan: true 
        }
      });

      // Incrementar contador de renovaciones (usando metadata en notes si existe)
      // En producción se podría agregar campo renewal_count

      return { enrollment: updated, message: 'Inscripción renovada exitosamente' };
    });
  }

  async enroll(data: {
    student_id: string; group_id: string; plan_id: string;
    start_date: Date; payment_methods: any[]; idempotency_key: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      // Validar cupo
      const group = await tx.academyGroup.findUnique({
        where: { id: data.group_id },
        include: { _count: { select: { enrollments: { where: { is_active: true } } } } }
      });
      if (!group) throw new NotFoundException('Grupo no encontrado');
      if (group._count.enrollments >= group.max_capacity) {
        throw new BadRequestException('Grupo sin cupo disponible');
      }

      // Validar que no tenga inscripción activa en grupo con horario superpuesto
      const existingEnrollments = await tx.academyEnrollment.findMany({
        where: { student_id: data.student_id, is_active: true },
        include: { group: true }
      });

      for (const enr of existingEnrollments) {
        if (this.hasScheduleOverlap(group, enr.group)) {
          throw new ConflictException('Horario superpuesto con otra inscripción activa');
        }
      }

      // Desactivar inscripciones previas del mismo estudiante
      await tx.academyEnrollment.updateMany({
        where: { student_id: data.student_id, is_active: true },
        data: { is_active: false }
      });

      // Calcular fechas
      const plan = await tx.academyPlan.findUnique({ where: { id: data.plan_id } });
      if (!plan) throw new NotFoundException('Plan no encontrado');

      const endDate = new Date(data.start_date);
      endDate.setDate(endDate.getDate() + plan.duration_days);

      // Calcular descuento por antigüedad
      const student = await tx.academyStudent.findUnique({
        where: { id: data.student_id },
        include: { enrollments: { orderBy: { created_at: 'asc' }, take: 1 } }
      });

      const discountCtx = new DiscountContext();
      discountCtx.addStrategy(new AntiquityDiscountStrategy());

      const firstEnrollment = student?.enrollments?.[0];
      const discount = firstEnrollment 
        ? discountCtx.applyAll(firstEnrollment.start_date, Number(plan.price))
        : { amount: 0, percentage: 0, reason: '' };

      const finalAmount = Number(plan.price) - discount.amount;

      // Crear inscripción
      const enrollment = await tx.academyEnrollment.create({
        data: {
          student_id: data.student_id,
          group_id: data.group_id,
          plan_id: data.plan_id,
          start_date: data.start_date,
          end_date: endDate,
        },
        include: { student: { include: { user: true } }, group: true, plan: true }
      });

      // Crear pago inicial - MODO OFFLINE: permitir sin turno abierto
      const shift = await tx.academyShift.findFirst({ where: { is_closed: false }, orderBy: { created_at: 'desc' } });
      
      let shiftId = shift?.id;
      if (!shiftId) {
        // Crear turno automático si no hay ninguno abierto (modo offline)
        const autoShift = await tx.academyShift.create({
          data: {
            opened_by: 'SYSTEM',
            opening_amount: 0,
          }
        });
        shiftId = autoShift.id;
      }
      
      await tx.academyPayment.create({
        data: {
          shift_id: shiftId,
          enrollment_id: enrollment.id,
          amount: Number(plan.price),
          discount_amount: discount.amount,
          discount_reason: discount.reason,
          final_amount: finalAmount,
          methods: data.payment_methods,
          idempotency_key: data.idempotency_key,
        }
      });

      return { enrollment, discount, finalAmount };
    }, { isolationLevel: 'Serializable' }); // ACID: evita race condition en cupo
  }

  async changeGroup(enrollmentId: string, newGroupId: string) {
    return this.prisma.$transaction(async (tx) => {
      const enrollment = await tx.academyEnrollment.findUnique({
        where: { id: enrollmentId },
        include: { group: true }
      });
      if (!enrollment) throw new NotFoundException('Inscripción no encontrada');

      const newGroup = await tx.academyGroup.findUnique({
        where: { id: newGroupId },
        include: { _count: { select: { enrollments: { where: { is_active: true } } } } }
      });
      if (!newGroup) throw new NotFoundException('Grupo destino no encontrado');
      if (newGroup._count.enrollments >= newGroup.max_capacity) {
        throw new BadRequestException('Grupo destino sin cupo');
      }

      // Validar no superposición con otras inscripciones activas
      const otherEnrollments = await tx.academyEnrollment.findMany({
        where: { student_id: enrollment.student_id, is_active: true, id: { not: enrollmentId } },
        include: { group: true }
      });
      for (const enr of otherEnrollments) {
        if (this.hasScheduleOverlap(newGroup, enr.group)) {
          throw new ConflictException('Superposición de horario con otra inscripción');
        }
      }

      return tx.academyEnrollment.update({
        where: { id: enrollmentId },
        data: { group_id: newGroupId },
        include: { group: true, plan: true, student: { include: { user: true } } }
      });
    });
  }

  async changePlan(enrollmentId: string, newPlanId: string) {
    return this.prisma.$transaction(async (tx) => {
      const enrollment = await tx.academyEnrollment.findUnique({
        where: { id: enrollmentId },
        include: { plan: true }
      });
      if (!enrollment) throw new NotFoundException('Inscripción no encontrada');

      const newPlan = await tx.academyPlan.findUnique({ where: { id: newPlanId } });
      if (!newPlan) throw new NotFoundException('Plan no encontrado');

      // Prorrateo: calcular días consumidos vs días totales del plan actual
      const now = new Date();
      const daysConsumed = Math.max(0, Math.floor((now.getTime() - enrollment.start_date.getTime()) / (1000 * 60 * 60 * 24)));
      const daysTotal = enrollment.plan.duration_days;
      const remainingRatio = Math.max(0, (daysTotal - daysConsumed) / daysTotal);

      const currentValueRemaining = Number(enrollment.plan.price) * remainingRatio;
      const newPlanPrice = Number(newPlan.price);
      let proratedAmount = 0;

      if (newPlanPrice > currentValueRemaining) {
        proratedAmount = newPlanPrice - currentValueRemaining; // Debe pagar diferencia
      } else {
        proratedAmount = -(currentValueRemaining - newPlanPrice); // Crédito a favor
      }

      // Nueva fecha de vencimiento desde hoy
      const newEndDate = new Date();
      newEndDate.setDate(newEndDate.getDate() + newPlan.duration_days);

      // Registrar cambio
      await tx.planChange.create({
        data: {
          enrollment_id: enrollmentId,
          old_plan_id: enrollment.plan_id,
          new_plan_id: newPlanId,
          prorated_amount: Math.abs(proratedAmount),
          reason: 'Cambio de plan con prorrateo automático',
        }
      });

      return tx.academyEnrollment.update({
        where: { id: enrollmentId },
        data: {
          plan_id: newPlanId,
          end_date: newEndDate,
        },
        include: { plan: true, group: true }
      });
    });
  }

  async freeze(enrollmentId: string, days: number, reason?: string) {
    const enrollment = await this.prisma.academyEnrollment.findUnique({
      where: { id: enrollmentId },
      include: { plan: true },
    });
    if (!enrollment) throw new NotFoundException('Inscripción no encontrada');
    if (enrollment.is_frozen) throw new BadRequestException('Ya está congelada');

    const maxFrozenDays = enrollment.plan.duration_days;
    if (enrollment.frozen_days_used + days > maxFrozenDays) {
      throw new BadRequestException(
        `Límite de congelación excedido. Máximo ${maxFrozenDays} días (usados: ${enrollment.frozen_days_used})`,
      );
    }

    const frozenUntil = new Date();
    frozenUntil.setDate(frozenUntil.getDate() + days);

    return this.prisma.academyEnrollment.update({
      where: { id: enrollmentId },
      data: {
        is_frozen: true,
        frozen_until: frozenUntil,
        frozen_days_used: enrollment.frozen_days_used + days,
        end_date: new Date(enrollment.end_date.getTime() + days * 24 * 60 * 60 * 1000),
      }
    });
  }

  async reactivate(enrollmentId: string) {
    const enrollment = await this.prisma.academyEnrollment.findUnique({ where: { id: enrollmentId } });
    if (!enrollment) throw new NotFoundException('Inscripción no encontrada');
    if (!enrollment.is_frozen) throw new BadRequestException('No está congelada');

    return this.prisma.academyEnrollment.update({
      where: { id: enrollmentId },
      data: {
        is_frozen: false,
        frozen_until: null,
      }
    });
  }

  private hasScheduleOverlap(g1: any, g2: any): boolean {
    // Verificar si hay días en común
    const commonDays = g1.days.filter((d: string) => g2.days.includes(d));
    if (commonDays.length === 0) return false;

    const toMin = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };

    const s1 = toMin(g1.schedule_start), e1 = toMin(g1.schedule_end);
    const s2 = toMin(g2.schedule_start), e2 = toMin(g2.schedule_end);

    return s1 < e2 && s2 < e1;
  }
}
