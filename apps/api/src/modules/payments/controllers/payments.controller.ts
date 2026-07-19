import { Controller, Post, Get, Body, UseGuards } from '@nestjs/common';
import { PaymentService } from '../services/payment.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../iam/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/roles.decorator';

@Controller('payments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PaymentsController {
  constructor(private paymentService: PaymentService) {}

  @Post()
  @RequirePermissions('payments:create')
  create(@Body() dto: any) {
    return this.paymentService.processPayment(dto);
  }

  @Get('overdue')
  @RequirePermissions('payments:read')
  overdue() {
    return this.paymentService.getOverdueStudents();
  }
}
