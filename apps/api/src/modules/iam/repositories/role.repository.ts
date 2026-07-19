import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { Role, Prisma } from '@prisma/client';

export interface IRoleRepository {
  findById(id: string): Promise<Role | null>;
  findByName(name: string): Promise<Role | null>;
  create(data: Prisma.RoleCreateInput): Promise<Role>;
  update(id: string, data: Prisma.RoleUpdateInput): Promise<Role>;
  delete(id: string): Promise<Role>;
  findAll(): Promise<Role[]>;
}

@Injectable()
export class RoleRepository implements IRoleRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Role | null> {
    return this.prisma.role.findUnique({ where: { id } });
  }

  async findByName(name: string): Promise<Role | null> {
    return this.prisma.role.findUnique({ where: { name } });
  }

  async create(data: Prisma.RoleCreateInput): Promise<Role> {
    return this.prisma.role.create({ data });
  }

  async update(id: string, data: Prisma.RoleUpdateInput): Promise<Role> {
    return this.prisma.role.update({ where: { id }, data });
  }

  async delete(id: string): Promise<Role> {
    // Verificar que no hay usuarios activos con este rol
    const count = await this.prisma.user.count({ where: { role_id: id, deleted_at: null } });
    if (count > 0) {
      throw new BadRequestException('No se puede eliminar un rol con usuarios activos');
    }
    return this.prisma.role.delete({ where: { id } });
  }

  async findAll(): Promise<Role[]> {
    return this.prisma.role.findMany({ orderBy: { created_at: 'desc' } });
  }
}
