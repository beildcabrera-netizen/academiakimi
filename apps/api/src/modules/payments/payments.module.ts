import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ShiftsController } from './controllers/shifts.controller';
import { PaymentsController } from './controllers/payments.controller';
import { ShiftService } from './services/shift.service';
import { PaymentService } from './services/payment.service';
import { PdfProcessor } from './processors/pdf.processor';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({ name: 'pdf' }),
  ],
  controllers: [ShiftsController, PaymentsController],
  providers: [ShiftService, PaymentService, PdfProcessor],
  exports: [ShiftService, PaymentService],
})
export class PaymentsModule {}
