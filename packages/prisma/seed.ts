import { PrismaClient, PaymentType, PaymentBase } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // 1. Roles base
  const adminRole = await prisma.role.upsert({
    where: { name: 'Super Admin' },
    update: {},
    create: {
      name: 'Super Admin',
      description: 'Control total del sistema',
      has_system_access: true,
      has_attendance: false,
      permissions: {
        academy_students: ['create','read','update','delete'],
        academy_groups: ['create','read','update','delete'],
        academy_plans: ['create','read','update','delete'],
        academy_enrollments: ['create','read','update','delete'],
        users: ['create','read','update','delete'],
        roles: ['create','read','update','delete'],
        shifts: ['create','read','update','delete'],
        payments: ['create','read','update','delete'],
        costs: ['create','read','update','delete'],
        payroll: ['create','read','update','delete'],
        reports: ['read'],
        settings: ['read','update'],
      },
    }
  });

  const receptionistRole = await prisma.role.upsert({
    where: { name: 'Recepcionista' },
    update: {},
    create: {
      name: 'Recepcionista',
      description: 'Atención al público, pagos y asistencia',
      has_system_access: true,
      has_attendance: true,
      permissions: {
        academy_students: ['create','read','update'],
        academy_enrollments: ['create','read'],
        shifts: ['create','read','update'],
        payments: ['create','read'],
      },
    }
  });

  const teacherRole = await prisma.role.upsert({
    where: { name: 'Profesor' },
    update: {},
    create: {
      name: 'Profesor',
      description: 'Instructor de natación',
      has_system_access: true,
      has_attendance: true,
      attendance_config: {
        late_policy: 'prorate',
        early_leave_policy: 'prorate',
        overtime_policy: 'cap_block',
        overtime_cap: 2,
        min_hours_to_pay: 1,
        auto_close_block: true,
      },
      permissions: {
        academy_groups: ['read'],
        academy_students: ['read'],
        academy_attendance: ['read'],
      },
    }
  });

  const pw = await bcrypt.hash('admin123', 12);
  const pwStaff = await bcrypt.hash('staff123', 12);

  // 2. Staff users
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@academia.com' },
    update: {},
    create: {
      email: 'admin@academia.com',
      password: pw,
      full_name: 'Administrador',
      ci: 'ADMIN-001',
      barcode: 'ACAD-ADMIN-001',
      role_id: adminRole.id,
      has_system_access: true,
      has_attendance: false,
      payment_type: PaymentType.NONE,
    }
  });

  const receptionistUser = await prisma.user.upsert({
    where: { email: 'recepcion@academia.com' },
    update: {},
    create: {
      email: 'recepcion@academia.com',
      password: pwStaff,
      full_name: 'María García',
      ci: 'STAFF-002',
      barcode: 'ACAD-RECEP-001',
      phone: '555-0102',
      role_id: receptionistRole.id,
      has_system_access: true,
      has_attendance: true,
      payment_type: PaymentType.MONTH,
      payment_base: PaymentBase.FIXED,
      fixed_amount: 8000,
    }
  });

  const teacherUser = await prisma.user.upsert({
    where: { email: 'profesor@academia.com' },
    update: {},
    create: {
      email: 'profesor@academia.com',
      password: pwStaff,
      full_name: 'Carlos López',
      ci: 'STAFF-003',
      barcode: 'ACAD-PROF-001',
      phone: '555-0103',
      role_id: teacherRole.id,
      has_system_access: true,
      has_attendance: true,
      payment_type: PaymentType.HOUR,
      payment_base: PaymentBase.HOURS,
      rate_amount: 150,
    }
  });

  // 3. Staff schedules for teacher
  const days = ['monday','tuesday','wednesday','thursday','friday'];
  for (let i = 1; i <= 5; i++) {
    await prisma.staffSchedule.create({
      data: {
        user_id: teacherUser.id,
        day_of_week: i,
        start_time: '14:00',
        end_time: '20:00',
      }
    });
  }

  // 4. Cost categories
  const costNames = ['Agua', 'Luz', 'Mantenimiento', 'Químicos', 'Alquiler', 'Otros'];
  const costCatMap = new Map<string, string>();
  for (const name of costNames) {
    const cat = await prisma.costCategory.upsert({
      where: { name },
      update: {},
      create: { name, description: `Gastos de ${name.toLowerCase()}` }
    });
    costCatMap.set(name, cat.id);
  }

  // 5. Message templates
  const templateDefs = [
    { code: 'BIRTHDAY', name: 'Cumpleaños', message: '¡Hola {name}! 🎉 Feliz cumpleaños. Te deseamos un día increíble. ¡Nadá feliz! 🏊‍♂️', placeholders: ['name'] },
    { code: 'OVERDUE', name: 'Recordatorio de Pago', message: 'Hola, su mensualidad está próxima a vencer. Por favor realice el pago. ¡Gracias!', placeholders: ['name'] },
    { code: 'WELCOME', name: 'Bienvenida', message: '¡Bienvenido/a {name} a la Academia de Natación! 🏊‍♂️ Su grupo es {group}.', placeholders: ['name', 'group'] },
  ];
  for (const t of templateDefs) {
    await prisma.messageTemplate.upsert({ where: { code: t.code }, update: {}, create: t });
  }

  // 6. Plans
  const planDefs = [
    { name: 'Mensual Regular', type: 'REGULAR' as const, price: 350, duration_days: 30, description: 'Plan mensual estándar' },
    { name: 'Quimestral', type: 'REGULAR' as const, price: 900, duration_days: 90, description: '3 meses con descuento' },
    { name: 'Semestral', type: 'REGULAR' as const, price: 1600, duration_days: 180, description: '6 meses con mayor descuento' },
    { name: 'Intensivo Verano', type: 'SPECIAL' as const, price: 500, duration_days: 15, description: 'Curso intensivo de verano' },
  ];
  const planMap = new Map<string, any>();
  for (const p of planDefs) {
    const plan = await prisma.academyPlan.upsert({ where: { name: p.name }, update: {}, create: p });
    planMap.set(p.name, plan);
  }

  // 7. Groups
  const grupoMatutino = await prisma.academyGroup.create({
    data: {
      name: 'Matutino Básico A',
      level: 'Básico',
      schedule_start: '08:00',
      schedule_end: '09:30',
      days: ['monday', 'wednesday', 'friday'],
      max_capacity: 15,
      tolerance_minutes: 15,
      plan_id: planMap.get('Mensual Regular')!.id,
      teacher_id: teacherUser.id,
    }
  });

  const grupoVespertino = await prisma.academyGroup.create({
    data: {
      name: 'Vespertino Intermedio B',
      level: 'Intermedio',
      schedule_start: '17:00',
      schedule_end: '18:30',
      days: ['tuesday', 'thursday'],
      max_capacity: 12,
      tolerance_minutes: 10,
      plan_id: planMap.get('Quimestral')!.id,
      teacher_id: teacherUser.id,
    }
  });

  const grupoIntensivo = await prisma.academyGroup.create({
    data: {
      name: 'Verano Intensivo',
      level: 'Todos los niveles',
      schedule_start: '10:00',
      schedule_end: '12:00',
      days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
      max_capacity: 20,
      tolerance_minutes: 5,
      plan_id: planMap.get('Intensivo Verano')!.id,
      teacher_id: teacherUser.id,
    }
  });

  // 8. Students
  const studentDefs = [
    { email: 'pedro@email.com', full_name: 'Pedro Martínez', ci: 'ALUM-001', phone: '555-1001', tutor_name: 'Ana Martínez', tutor_phone: '555-2001', emergency_contact: 'Ana Martínez', emergency_phone: '555-2001', birth_date: new Date('2015-06-15') },
    { email: 'laura@email.com', full_name: 'Laura Fernández', ci: 'ALUM-002', phone: '555-1002', tutor_name: 'Roberto Fernández', tutor_phone: '555-2002', emergency_contact: 'Roberto Fernández', emergency_phone: '555-2002', birth_date: new Date('2014-03-22') },
    { email: 'diego@email.com', full_name: 'Diego Ramírez', ci: 'ALUM-003', phone: '555-1003', tutor_name: 'Sofía Ramírez', tutor_phone: '555-2003', emergency_contact: 'Sofía Ramírez', emergency_phone: '555-2003', birth_date: new Date('2016-11-08') },
    { email: 'valentina@email.com', full_name: 'Valentina Torres', ci: 'ALUM-004', phone: '555-1004', tutor_name: 'Jorge Torres', tutor_phone: '555-2004', emergency_contact: 'Jorge Torres', emergency_phone: '555-2004', birth_date: new Date('2013-09-30') },
    { email: 'santiago@email.com', full_name: 'Santiago Gómez', ci: 'ALUM-005', phone: '555-1005', tutor_name: 'Lucía Gómez', tutor_phone: '555-2005', emergency_contact: 'Lucía Gómez', emergency_phone: '555-2005', birth_date: new Date('2015-02-14') },
  ];

  const studentIds: string[] = [];
  for (const s of studentDefs) {
    const hashed = await bcrypt.hash('alumno123', 12);
    const user = await prisma.user.create({
      data: {
        email: s.email,
        password: hashed,
        full_name: s.full_name,
        ci: s.ci,
        barcode: `ACAD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
        phone: s.phone,
        role_id: receptionistRole.id,
        has_system_access: false,
        has_attendance: true,
        payment_type: PaymentType.NONE,
      }
    });
    const student = await prisma.academyStudent.create({
      data: {
        user_id: user.id,
        tutor_name: s.tutor_name,
        tutor_phone: s.tutor_phone,
        emergency_contact: s.emergency_contact,
        emergency_phone: s.emergency_phone,
        birth_date: s.birth_date,
      }
    });
    studentIds.push(student.id);
  }

  // 9. Enrollments
  const now = new Date();
  const daysAgo = (d: number) => { const dt = new Date(now); dt.setDate(dt.getDate() - d); return dt; };
  const daysFromNow = (d: number) => { const dt = new Date(now); dt.setDate(dt.getDate() + d); return dt; };

  // Active enrollment: Pedro in Matutino (Mensual)
  const enr1 = await prisma.academyEnrollment.create({
    data: {
      student_id: studentIds[0],
      group_id: grupoMatutino.id,
      plan_id: planMap.get('Mensual Regular')!.id,
      start_date: daysAgo(25),
      end_date: daysFromNow(5),
      is_active: true,
    }
  });

  // Active enrollment: Laura in Vespertino (Quimestral)
  const enr2 = await prisma.academyEnrollment.create({
    data: {
      student_id: studentIds[1],
      group_id: grupoVespertino.id,
      plan_id: planMap.get('Quimestral')!.id,
      start_date: daysAgo(45),
      end_date: daysFromNow(45),
      is_active: true,
    }
  });

  // Active enrollment: Diego in Matutino (Mensual)
  const enr3 = await prisma.academyEnrollment.create({
    data: {
      student_id: studentIds[2],
      group_id: grupoMatutino.id,
      plan_id: planMap.get('Mensual Regular')!.id,
      start_date: daysAgo(60),
      end_date: daysFromNow(-30),
      is_active: true,
    }
  });

  // Expired enrollment: Valentina (overdue)
  const enr4 = await prisma.academyEnrollment.create({
    data: {
      student_id: studentIds[3],
      group_id: grupoMatutino.id,
      plan_id: planMap.get('Mensual Regular')!.id,
      start_date: daysAgo(60),
      end_date: daysAgo(5),
      is_active: true,
    }
  });

  // Frozen enrollment: Santiago
  const enr5 = await prisma.academyEnrollment.create({
    data: {
      student_id: studentIds[4],
      group_id: grupoIntensivo.id,
      plan_id: planMap.get('Intensivo Verano')!.id,
      start_date: daysAgo(30),
      end_date: daysFromNow(15),
      is_active: true,
      is_frozen: true,
      frozen_until: daysFromNow(7),
      frozen_days_used: 5,
    }
  });

  // 10. Attendances for the last 7 days
  const enrollments = [enr1, enr2, enr3];
  for (let day = 7; day >= 1; day--) {
    for (const enr of enrollments) {
      if (Math.random() > 0.25) {
        const entry = new Date();
        entry.setDate(entry.getDate() - day);
        entry.setHours(8 + Math.floor(Math.random() * 2), Math.floor(Math.random() * 30));
        const exit = new Date(entry);
        exit.setHours(entry.getHours() + 1, entry.getMinutes() + 30 + Math.floor(Math.random() * 20));

        await prisma.academyAttendance.create({
          data: {
            enrollment_id: enr.id,
            entry_time: entry,
            exit_time: exit,
            is_on_time: Math.random() > 0.2,
          }
        });
      }
    }
  }

  // 11. Staff attendances for teacher
  for (let day = 7; day >= 0; day--) {
    const entry = new Date();
    entry.setDate(entry.getDate() - day);
    entry.setHours(14, 0);
    const exit = new Date(entry);
    exit.setHours(20, 0);
    await prisma.staffAttendance.create({
      data: {
        user_id: teacherUser.id,
        entry_time: entry,
        exit_time: exit,
        actual_hours: 6,
      }
    });
  }

  // 12. Shift + Payments
  const shift = await prisma.academyShift.create({
    data: {
      opened_by: receptionistUser.id,
      opening_amount: 500,
    }
  });

  const paymentMethods = [{ method: 'cash', amount: 350 }];
  await prisma.academyPayment.create({
    data: {
      shift_id: shift.id,
      enrollment_id: enr1.id,
      amount: 350,
      discount_amount: 0,
      discount_reason: '',
      final_amount: 350,
      methods: paymentMethods,
      idempotency_key: `seed-pay-${enr1.id}`,
      paid_at: daysAgo(25),
    }
  });

  await prisma.academyPayment.create({
    data: {
      shift_id: shift.id,
      enrollment_id: enr2.id,
      amount: 900,
      discount_amount: 90,
      discount_reason: 'Antigüedad 3 meses (-10%)',
      final_amount: 810,
      methods: [{ method: 'transfer', amount: 810 }],
      idempotency_key: `seed-pay-${enr2.id}`,
      paid_at: daysAgo(45),
    }
  });

  await prisma.academyPayment.create({
    data: {
      shift_id: shift.id,
      enrollment_id: enr3.id,
      amount: 350,
      discount_amount: 35,
      discount_reason: 'Antigüedad 2 meses (-10%)',
      final_amount: 315,
      methods: [{ method: 'cash', amount: 200 }, { method: 'card', amount: 115 }],
      idempotency_key: `seed-pay-${enr3.id}`,
      paid_at: daysAgo(60),
    }
  });

  // 13. Shift movements
  await prisma.shiftMovement.create({
    data: {
      shift_id: shift.id,
      user_id: receptionistUser.id,
      type: 'WITHDRAWAL',
      amount: 200,
      reason: 'Retiro para cambio',
    }
  });

  await prisma.shiftMovement.create({
    data: {
      shift_id: shift.id,
      user_id: receptionistUser.id,
      type: 'ADJUSTMENT',
      amount: 50,
      reason: 'Ajuste por diferencia en cierre anterior',
    }
  });

  // 14. Payroll
  await prisma.payroll.create({
    data: {
      user_id: teacherUser.id,
      period_start: new Date(now.getFullYear(), now.getMonth(), 1),
      period_end: new Date(now.getFullYear(), now.getMonth() + 1, 0),
      hours_registered: 150,
      hours_expected: 160,
      hours_to_pay: 150,
      payment_type: PaymentType.HOUR,
      rate_amount: 150,
      total_amount: 22500,
      advances: 0,
      deductions: 0,
      final_amount: 22500,
      status: 'APPROVED',
    }
  });

  // 15. Operational costs
  const costCategories = await prisma.costCategory.findMany();
  await prisma.operationalCost.create({
    data: {
      category_id: costCategories.find(c => c.name === 'Agua')!.id,
      amount: 1200,
      description: 'Factura de agua del mes',
      date: daysAgo(5),
      responsible: 'Administrador',
    }
  });

  await prisma.operationalCost.create({
    data: {
      category_id: costCategories.find(c => c.name === 'Luz')!.id,
      amount: 2500,
      description: 'Factura de electricidad del mes',
      date: daysAgo(3),
      responsible: 'Administrador',
    }
  });

  await prisma.operationalCost.create({
    data: {
      category_id: costCategories.find(c => c.name === 'Químicos')!.id,
      amount: 800,
      description: 'Cloro y productos de limpieza',
      date: daysAgo(2),
      responsible: 'Carlos López',
    }
  });

  // ==========================================
  // DATOS ADICIONALES PARA TESTING COMPLETO
  // ==========================================

  // 16. Rol Cajero (para testing de permisos)
  const cashierRole = await prisma.role.create({
    data: {
      name: 'Cajero',
      description: 'Solo pagos y turnos',
      has_system_access: true,
      has_attendance: false,
      permissions: {
        shifts: ['create', 'read', 'update'],
        payments: ['create', 'read'],
      },
    }
  });

  // 17. Rol Supervisor (para testing de aprobaciones)
  const supervisorRole = await prisma.role.create({
    data: {
      name: 'Supervisor',
      description: 'Aprobación de nómina y reportes',
      has_system_access: true,
      has_attendance: false,
      permissions: {
        payroll: ['read', 'update'],
        reports: ['read'],
        costs: ['read', 'create'],
      },
    }
  });

  // 18. Usuario Cajero
  const cashierUser = await prisma.user.create({
    data: {
      email: 'cajero@academia.com',
      password: pwStaff,
      full_name: 'Juan Pérez',
      ci: 'STAFF-004',
      barcode: 'ACAD-CAJ-001',
      phone: '555-0104',
      role_id: cashierRole.id,
      has_system_access: true,
      has_attendance: false,
      payment_type: PaymentType.HOUR,
      payment_base: PaymentBase.HOURS,
      rate_amount: 100,
    }
  });

  // 19. Usuario Profesor con acceso al sistema (FIX del problema crítico)
  const teacherWithAccessRole = await prisma.role.create({
    data: {
      name: 'Profesor Senior',
      description: 'Instructor con acceso limitado a sus grupos',
      has_system_access: true,
      has_attendance: true,
      attendance_config: {
        late_policy: 'prorate',
        early_leave_policy: 'prorate',
        overtime_policy: 'cap_block',
        overtime_cap: 2,
        min_hours_to_pay: 1,
        auto_close_block: true,
      },
      permissions: {
        academy_groups: ['read'],
        academy_enrollments: ['read'],
        academy_attendance: ['read', 'create'],
      },
    }
  });

  const seniorTeacherUser = await prisma.user.create({
    data: {
      email: 'profesor.senior@academia.com',
      password: pwStaff,
      full_name: 'Ana Rodríguez',
      ci: 'STAFF-005',
      barcode: 'ACAD-PROF-002',
      phone: '555-0105',
      role_id: teacherWithAccessRole.id,
      has_system_access: true,
      has_attendance: true,
      payment_type: PaymentType.HOUR,
      payment_base: PaymentBase.HOURS,
      rate_amount: 180,
    }
  });

  // 20. Estudiante inactivo/eliminado
  const inactiveStudentUser = await prisma.user.create({
    data: {
      email: 'inactive@email.com',
      password: await bcrypt.hash('alumno123', 12),
      full_name: 'Estudiante Inactivo',
      ci: 'ALUM-INACTIVE',
      barcode: `ACAD-INACTIVE-${Date.now().toString(36).toUpperCase()}`,
      phone: '555-9999',
      role_id: receptionistRole.id,
      has_system_access: false,
      has_attendance: true,
      is_active: false,
      payment_type: PaymentType.NONE,
    }
  });

  await prisma.academyStudent.create({
    data: {
      user_id: inactiveStudentUser.id,
      tutor_name: 'Tutor Inactivo',
      tutor_phone: '555-9998',
      emergency_contact: 'Tutor Inactivo',
      emergency_phone: '555-9998',
      birth_date: new Date('2015-01-01'),
      deleted_at: new Date(),
    }
  });

  // 21. Grupo lleno (al máximo de capacidad)
  const grupoLleno = await prisma.academyGroup.create({
    data: {
      name: 'Grupo Lleno Test',
      level: 'Avanzado',
      schedule_start: '07:00',
      schedule_end: '08:30',
      days: ['monday', 'wednesday'],
      max_capacity: 2,
      tolerance_minutes: 10,
      plan_id: planMap.get('Mensual Regular')!.id,
      teacher_id: seniorTeacherUser.id,
    }
  });

  // Crear 2 estudiantes para llenar el grupo
  const studentLleno1 = await prisma.user.create({
    data: {
      email: 'lleno1@email.com',
      password: await bcrypt.hash('alumno123', 12),
      full_name: 'Alumno Lleno 1',
      ci: 'ALUM-LLENO1',
      barcode: `ACAD-LLENO1-${Date.now().toString(36).toUpperCase()}`,
      role_id: receptionistRole.id,
      has_system_access: false,
      has_attendance: true,
      payment_type: PaymentType.NONE,
    }
  });

  const studentLleno2 = await prisma.user.create({
    data: {
      email: 'lleno2@email.com',
      password: await bcrypt.hash('alumno123', 12),
      full_name: 'Alumno Lleno 2',
      ci: 'ALUM-LLENO2',
      barcode: `ACAD-LLENO2-${Date.now().toString(36).toUpperCase()}`,
      role_id: receptionistRole.id,
      has_system_access: false,
      has_attendance: true,
      payment_type: PaymentType.NONE,
    }
  });

  const stdLleno1 = await prisma.academyStudent.create({
    data: {
      user_id: studentLleno1.id,
      tutor_name: 'Tutor Lleno 1',
      tutor_phone: '555-1111',
    }
  });

  const stdLleno2 = await prisma.academyStudent.create({
    data: {
      user_id: studentLleno2.id,
      tutor_name: 'Tutor Lleno 2',
      tutor_phone: '555-2222',
    }
  });

  // Inscribir ambos para llenar el grupo
  await prisma.academyEnrollment.create({
    data: {
      student_id: stdLleno1.id,
      group_id: grupoLleno.id,
      plan_id: planMap.get('Mensual Regular')!.id,
      start_date: daysAgo(10),
      end_date: daysFromNow(20),
      is_active: true,
    }
  });

  await prisma.academyEnrollment.create({
    data: {
      student_id: stdLleno2.id,
      group_id: grupoLleno.id,
      plan_id: planMap.get('Mensual Regular')!.id,
      start_date: daysAgo(10),
      end_date: daysFromNow(20),
      is_active: true,
    }
  });

  // 22. Grupo vacío
  await prisma.academyGroup.create({
    data: {
      name: 'Grupo Vacío Test',
      level: 'Principiante',
      schedule_start: '19:00',
      schedule_end: '20:30',
      days: ['tuesday', 'thursday'],
      max_capacity: 10,
      tolerance_minutes: 15,
      plan_id: planMap.get('Mensual Regular')!.id,
      teacher_id: teacherUser.id,
    }
  });

  // 23. Turnos cerrados (historial)
  const closedShift1 = await prisma.academyShift.create({
    data: {
      opened_by: receptionistUser.id,
      opening_amount: 1000,
      closing_amount: 4500,
      expected_amount: 4600,
      discrepancy: -100,
      is_closed: true,
      closed_by: adminUser.id,
      closed_at: daysAgo(2),
    }
  });

  const closedShift2 = await prisma.academyShift.create({
    data: {
      opened_by: cashierUser.id,
      opening_amount: 500,
      closing_amount: 2800,
      expected_amount: 2800,
      discrepancy: 0,
      is_closed: true,
      closed_by: receptionistUser.id,
      closed_at: daysAgo(1),
    }
  });

  // 24. Pagos con múltiples métodos combinados
  const multiMethodEnrollment = enr1;
  await prisma.academyPayment.create({
    data: {
      shift_id: shift.id,
      enrollment_id: multiMethodEnrollment.id,
      amount: 350,
      discount_amount: 0,
      final_amount: 350,
      methods: [
        { method: 'cash', amount: 200 },
        { method: 'card', amount: 100 },
        { method: 'transfer', amount: 50 },
      ],
      idempotency_key: `seed-multi-pay-${Date.now()}`,
      paid_at: daysAgo(1),
    }
  });

  // 25. Liquidaciones en diferentes estados
  const nowDate = new Date();
  await prisma.payroll.create({
    data: {
      user_id: teacherUser.id,
      period_start: new Date(nowDate.getFullYear(), nowDate.getMonth() - 1, 1),
      period_end: new Date(nowDate.getFullYear(), nowDate.getMonth(), 0),
      hours_registered: 140,
      hours_expected: 160,
      hours_to_pay: 140,
      payment_type: PaymentType.HOUR,
      rate_amount: 150,
      total_amount: 21000,
      advances: 5000,
      deductions: 0,
      final_amount: 16000,
      status: 'PAID',
      paid_at: daysAgo(10),
    }
  });

  await prisma.payroll.create({
    data: {
      user_id: seniorTeacherUser.id,
      period_start: new Date(nowDate.getFullYear(), nowDate.getMonth(), 1),
      period_end: new Date(nowDate.getFullYear(), nowDate.getMonth() + 1, 0),
      hours_registered: 80,
      hours_expected: 160,
      hours_to_pay: 80,
      payment_type: PaymentType.HOUR,
      rate_amount: 180,
      total_amount: 14400,
      advances: 0,
      deductions: 0,
      final_amount: 14400,
      status: 'PENDING',
    }
  });

  // 26. Costos en todas las categorías restantes
  const remainingCategories = costCategories.filter(c => !['Agua', 'Luz', 'Químicos'].includes(c.name));
  for (const cat of remainingCategories) {
    await prisma.operationalCost.create({
      data: {
        category_id: cat.id,
        amount: Math.floor(Math.random() * 2000) + 500,
        description: `Gasto de ${cat.name.toLowerCase()} - test`,
        date: daysAgo(Math.floor(Math.random() * 30)),
        responsible: 'Administrador',
      }
    });
  }

  // 27. Asistencias manuales vs automáticas
  await prisma.academyAttendance.create({
    data: {
      enrollment_id: enr1.id,
      entry_time: daysAgo(3),
      exit_time: new Date(new Date().setHours(10, 30)),
      is_manual: true,
      is_on_time: true,
      notes: 'Registro manual por falla en escáner',
    }
  });

  // 28. Cambio de plan registrado
  await prisma.planChange.create({
    data: {
      enrollment_id: enr2.id,
      old_plan_id: planMap.get('Mensual Regular')!.id,
      new_plan_id: planMap.get('Quimestral')!.id,
      prorated_amount: 550,
      reason: 'Upgrade a plan quimestral por viaje familiar',
      changed_at: daysAgo(50),
    }
  });

  // 29. Datos históricos (más de 30 días)
  const historicalDate = new Date();
  historicalDate.setDate(historicalDate.getDate() - 60);
  
  await prisma.academyAttendance.create({
    data: {
      enrollment_id: enr1.id,
      entry_time: historicalDate,
      exit_time: new Date(historicalDate.setHours(10, 0)),
      is_manual: false,
      is_on_time: true,
    }
  });

  // 30. AppSettings básicos
  await prisma.appSetting.create({
    data: {
      key: 'business_hours',
      value: {
        open: '07:00',
        close: '21:00',
        days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
      },
    }
  });

  await prisma.appSetting.create({
    data: {
      key: 'grace_period_minutes',
      value: 15,
    }
  });

  console.log('✅ Seed completed successfully');
  console.log('   👤 admin@academia.com / admin123');
  console.log('   👤 recepcion@academia.com / staff123');
  console.log('   👤 profesor@academia.com / staff123');
  console.log('   👤 5 students (alumno123)');
  console.log(`   📦 ${enrollments.length + 2} enrollments, ${shift.id} shift, 3 payments`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
