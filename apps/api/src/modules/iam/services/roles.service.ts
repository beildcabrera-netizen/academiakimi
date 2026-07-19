import { Injectable, ConflictException } from '@nestjs/common';
import { RoleRepository } from '../repositories/role.repository';
import { CreateRoleDto } from '../dto/create-role.dto';

@Injectable()
export class RolesService {
  constructor(private roleRepo: RoleRepository) {}

  async create(dto: CreateRoleDto) {
    const exists = await this.roleRepo.findByName(dto.name);
    if (exists) throw new ConflictException('Ya existe un rol con ese nombre');

    return this.roleRepo.create({
      name: dto.name,
      description: dto.description,
      has_system_access: dto.has_system_access,
      has_attendance: dto.has_attendance,
      attendance_config: dto.attendance_config || {},
      permissions: dto.permissions || {},
    });
  }

  async findAll() {
    return this.roleRepo.findAll();
  }

  async update(id: string, dto: Partial<CreateRoleDto>) {
    return this.roleRepo.update(id, {
      name: dto.name,
      description: dto.description,
      has_system_access: dto.has_system_access,
      has_attendance: dto.has_attendance,
      attendance_config: dto.attendance_config,
      permissions: dto.permissions,
    });
  }

  async remove(id: string) {
    return this.roleRepo.delete(id);
  }
}
