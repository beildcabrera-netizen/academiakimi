import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserRepository } from '../iam/repositories/user.repository';
import { isWithinTimeWindow } from './time-window.util';

export interface ScanResult {
  success: boolean;
  type: 'student' | 'staff' | 'unknown';
  action: 'entry' | 'exit';
  name: string;
  group?: string;
  message: string;
  sound: 'success' | 'error' | 'warning';
}

@Injectable()
export class AccessService {
  constructor(
    private userRepo: UserRepository,
    private prisma: PrismaService,
  ) {}

  async processScan(barcode: string): Promise<ScanResult> {
    const user = await this.userRepo.findByBarcode(barcode);
    
    if (!user) {
      return {
        success: false,
        type: 'unknown',
        action: 'entry',
        name: 'Desconocido',
        message: 'Código no encontrado en el sistema',
        sound: 'error',
      };
    }

    // Verificar si tiene asistencia habilitada
    if (!user.has_attendance) {
      return {
        success: false,
        type: 'unknown',
        action: 'entry',
        name: user.full_name,
        message: 'Usuario sin acceso habilitado',
        sound: 'error',
      };
    }

    // Determinar si es alumno o personal
    const isStudent = (user as any).student_profile !== null;
    
    if (isStudent) {
      return this.processStudentAccess(user);
    } else {
      return this.processStaffAccess(user);
    }
  }

  async manualRegister(userId: string, action: 'entry' | 'exit'): Promise<ScanResult> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    if (!(user as any).has_attendance) {
      return {
        success: false, type: 'unknown', action,
        name: (user as any).full_name,
        message: 'Usuario sin acceso habilitado', sound: 'error',
      };
    }
    const isStudent = (user as any).student_profile !== null;
    if (isStudent) {
      return this.processStudentAccess(user, action, true);
    }
    return this.processStaffAccess(user, action, true);
  }

  private async processStudentAccess(user: any, forcedAction?: 'entry' | 'exit', isManual = false): Promise<ScanResult> {
    const enrollment = user.student_profile?.enrollments?.find((e: any) => e.is_active);
    
    if (!enrollment) {
      return {
        success: false, type: 'student', action: forcedAction || 'entry',
        name: user.full_name, message: 'Sin inscripción activa', sound: 'error',
      };
    }

    if (enrollment.is_frozen) {
      return {
        success: false, type: 'student', action: forcedAction || 'entry',
        name: user.full_name, message: 'Inscripción congelada', sound: 'warning',
      };
    }

    const now = new Date();
    const group = enrollment.group;

    // Saltar validación horario en registro manual (recepcionista autoriza)
    if (!isManual) {
      const currentTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
      if (!isWithinTimeWindow(currentTime, group.schedule_start, group.schedule_end, group.tolerance_minutes)) {
        return {
          success: false, type: 'student', action: forcedAction || 'entry',
          name: user.full_name, group: group.name,
          message: `Fuera de horario (${group.schedule_start} - ${group.schedule_end})`, sound: 'warning',
        };
      }
    }

    // VALIDACIÓN CRÍTICA: Evitar doble entrada sin salida intermedia
    const lastAttendance = await this.prisma.academyAttendance.findFirst({
      where: { enrollment_id: enrollment.id },
      orderBy: { entry_time: 'desc' },
    });

    // Si hay una asistencia sin exit_time, forzar salida
    const action: 'entry' | 'exit' = forcedAction || (lastAttendance && !lastAttendance.exit_time ? 'exit' : 'entry');

    if (action === 'entry') {
      await this.prisma.academyAttendance.create({
        data: {
          enrollment_id: enrollment.id,
          entry_time: now,
          is_on_time: !isManual,
          is_manual: isManual,
        }
      });
    } else if (lastAttendance) {
      await this.prisma.academyAttendance.update({
        where: { id: lastAttendance.id },
        data: { exit_time: now }
      });
    }

    await this.prisma.accessLog.create({
      data: {
        user_id: user.id,
        action: action.toUpperCase() as any,
        context: 'ACADEMY',
        barcode: user.barcode || user.ci,
        metadata: { group_name: group.name, schedule_status: 'on_time' },
        is_manual: isManual,
      }
    });

    return {
      success: true, type: 'student', action,
      name: user.full_name, group: group.name,
      message: action === 'entry' ? 'Bienvenido a clase' : 'Hasta luego',
      sound: 'success',
    };
  }

  private async processStaffAccess(user: any, forcedAction?: 'entry' | 'exit', isManual = false): Promise<ScanResult> {
    const now = new Date();
    
    const lastAttendance = await this.prisma.staffAttendance.findFirst({
      where: { user_id: user.id },
      orderBy: { entry_time: 'desc' },
    });

    const action: 'entry' | 'exit' = forcedAction || (lastAttendance && !lastAttendance.exit_time ? 'exit' : 'entry');

    if (action === 'entry') {
      await this.prisma.staffAttendance.create({
        data: {
          user_id: user.id,
          entry_time: now,
          is_manual: isManual,
        }
      });
    } else if (lastAttendance) {
      const hours = (now.getTime() - lastAttendance.entry_time.getTime()) / (1000 * 60 * 60);
      await this.prisma.staffAttendance.update({
        where: { id: lastAttendance.id },
        data: { 
          exit_time: now,
          actual_hours: Math.round(hours * 100) / 100
        }
      });
    }

    await this.prisma.accessLog.create({
      data: {
        user_id: user.id,
        action: action.toUpperCase() as any,
        context: 'STAFF',
        barcode: user.barcode || user.ci,
        is_manual: isManual,
      }
    });

    return {
      success: true, type: 'staff', action,
      name: user.full_name,
      message: action === 'entry' ? 'Entrada registrada' : 'Salida registrada',
      sound: 'success',
    };
  }
}

