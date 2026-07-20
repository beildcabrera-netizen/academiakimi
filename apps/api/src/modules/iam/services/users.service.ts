import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { UserRepository } from '../repositories/user.repository';
import { RoleRepository } from '../repositories/role.repository';
import { PasswordService } from './password.service';
import { CreateUserDto } from '../dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private userRepo: UserRepository,
    private roleRepo: RoleRepository,
    private passwordService: PasswordService,
  ) {}

  async create(dto: CreateUserDto) {
    // Validar CI único
    const existingCI = await this.userRepo.findByCI(dto.ci);
    if (existingCI) throw new ConflictException('CI ya registrado');

    // Validar email único
    const existingEmail = await this.userRepo.findByEmail(dto.email);
    if (existingEmail) throw new ConflictException('Email ya registrado');

    // Validar rol existe
    const role = await this.roleRepo.findById(dto.role_id);
    if (!role) throw new NotFoundException('Rol no encontrado');

    const hashedPassword = await this.passwordService.hash(dto.password);

    // Generar barcode único si no se proporciona
    const barcode = dto.barcode || `ACAD-${Date.now().toString(36).toUpperCase()}`;

    return this.userRepo.create({
      email: dto.email,
      password: hashedPassword,
      full_name: dto.full_name,
      ci: dto.ci,
      barcode,
      phone: dto.phone,
      role: { connect: { id: dto.role_id } },
      has_system_access: dto.has_system_access ?? role.has_system_access,
      has_attendance: dto.has_attendance ?? role.has_attendance,
      payment_type: dto.payment_type,
      payment_base: dto.payment_base,
      rate_amount: dto.rate_amount,
      fixed_amount: dto.fixed_amount,
    });
  }

  async findAll(page = 1, limit = 50, search?: string) {
    const where = search ? {
      OR: [
        { full_name: { contains: search, mode: 'insensitive' as any } },
        { ci: { contains: search, mode: 'insensitive' as any } },
        { email: { contains: search, mode: 'insensitive' as any } },
      ]
    } : {};

    const [users, total] = await Promise.all([
      this.userRepo.findAll({ skip: (page - 1) * limit, take: limit, where }),
      this.userRepo.count(where),
    ]);

    return { users, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const user = await this.userRepo.findById(id);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async update(id: string, dto: Partial<CreateUserDto>) {
    const updateData: any = { ...dto };
    if (dto.password) {
      updateData.password = await this.passwordService.hash(dto.password);
    }
    return this.userRepo.update(id, updateData);
  }

  async remove(id: string) {
    // Validar que el usuario no tenga entidades relacionadas críticas
    const user = await this.userRepo.findById(id);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    // No permitir eliminación de usuarios con turnos abiertos
    const openShifts = await this.prisma.academyShift.count({
      where: { opened_by: id, is_closed: false }
    });
    if (openShifts > 0) {
      throw new ConflictException('No se puede eliminar: tiene turnos de caja abiertos');
    }

    // Soft delete en lugar de eliminación física
    return this.userRepo.update(id, { is_active: false, deleted_at: new Date() });
  }

  async findByBarcode(barcode: string) {
    return this.userRepo.findByBarcode(barcode);
  }
}
