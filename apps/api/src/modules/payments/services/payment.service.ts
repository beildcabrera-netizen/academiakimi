import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { DiscountContext, AntiquityDiscountStrategy } from '../../academy/strategies/discount.strategy';
import { Queue } from 'bull';
import { InjectQueue } from '@nestjs/bull';

@Injectable()
export class PaymentService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('pdf') private pdfQueue: Queue,
  ) {}

  async processPayment(data: {
    shift_id?: string;
    enrollment_id: string;
    methods: { method: string; amount: number }[];
    idempotency_key: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      // Idempotencia
      const existing = await tx.academyPayment.findUnique({
        where: { idempotency_key: data.idempotency_key }
      });
      if (existing) throw new ConflictException('Pago ya procesado');

      const enrollment = await tx.academyEnrollment.findUnique({
        where: { id: data.enrollment_id },
        include: { plan: true, student: { include: { user: true, enrollments: { orderBy: { created_at: 'asc' }, take: 1 } } } }
      });
      if (!enrollment) throw new NotFoundException('Inscripción no encontrada');

      const baseAmount = Number(enrollment.plan.price);

      // Descuento por antigüedad
      const discountCtx = new DiscountContext();
      discountCtx.addStrategy(new AntiquityDiscountStrategy());
      const firstEnrollment = enrollment.student.enrollments[0];
      const discount = firstEnrollment
        ? discountCtx.applyAll(firstEnrollment.start_date, baseAmount)
        : { amount: 0, percentage: 0, reason: '' };

      const finalAmount = baseAmount - discount.amount;

      // VALIDACIÓN CRÍTICA: La suma de métodos debe igualar el monto final
      const totalMethods = data.methods.reduce((sum, m) => sum + m.amount, 0);
      if (Math.abs(totalMethods - finalAmount) > 0.01) {
        throw new ConflictException(
          `La suma de los métodos de pago (${totalMethods}) no coincide con el monto final (${finalAmount})`
        );
      }

      // MODO OFFLINE: Si no hay shift_id, crear turno automático
      let shiftId = data.shift_id;
      if (!shiftId) {
        const existingShift = await tx.academyShift.findFirst({ 
          where: { is_closed: false } 
        });
        if (existingShift) {
          shiftId = existingShift.id;
        } else {
          // Crear turno automático para modo offline
          const autoShift = await tx.academyShift.create({
            data: {
              opened_by: 'SYSTEM',
              opening_amount: 0,
            }
          });
          shiftId = autoShift.id;
        }
      }

      const payment = await tx.academyPayment.create({
        data: {
          shift_id: shiftId,
          enrollment_id: data.enrollment_id,
          amount: baseAmount,
          discount_amount: discount.amount,
          discount_reason: discount.reason,
          final_amount: finalAmount,
          methods: data.methods,
          idempotency_key: data.idempotency_key,
        },
        include: {
          enrollment: {
            include: {
              student: { include: { user: true } },
              plan: true,
              group: true,
            }
          }
        }
      });

      // Extender fecha de vencimiento
      const newEndDate = new Date();
      newEndDate.setDate(newEndDate.getDate() + enrollment.plan.duration_days);
      await tx.academyEnrollment.update({
        where: { id: data.enrollment_id },
        data: { end_date: newEndDate }
      });

      // Generar PDF asíncrono
      await this.pdfQueue.add('generate-receipt', {
        paymentId: payment.id,
        studentName: payment.enrollment.student.user.full_name,
        planName: payment.enrollment.plan.name,
        baseAmount,
        discount,
        finalAmount,
        methods: data.methods,
      });

      return payment;
    }, { isolationLevel: 'Serializable' });
  }

  async getOverdueStudents() {
    const now = new Date();
    const enrollments = await this.prisma.academyEnrollment.findMany({
      where: {
        is_active: true,
        end_date: { lt: now },
      },
      include: {
        student: { include: { user: true } },
        plan: true,
        group: true,
        payments: { orderBy: { paid_at: 'desc' }, take: 1 }
      }
    });

    return enrollments.map(e => ({
      ...e,
      days_overdue: Math.floor((now.getTime() - e.end_date.getTime()) / (1000 * 60 * 60 * 24)),
    }));
  }
}
