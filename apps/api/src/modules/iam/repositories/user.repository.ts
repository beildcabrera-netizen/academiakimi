import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { User, Prisma } from '@prisma/client';

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByBarcode(barcode: string): Promise<User | null>;
  findByCI(ci: string): Promise<User | null>;
  create(data: Prisma.UserCreateInput): Promise<User>;
  update(id: string, data: Prisma.UserUpdateInput): Promise<User>;
  findAll(params: { skip?: number; take?: number; where?: Prisma.UserWhereInput }): Promise<User[]>;
  count(where?: Prisma.UserWhereInput): Promise<number>;
}

@Injectable()
export class UserRepository implements IUserRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ 
      where: { id, deleted_at: null },
      include: { role: true, student_profile: true }
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ 
      where: { email, deleted_at: null },
      include: { role: true }
    });
  }

  async findByBarcode(barcode: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: {
        OR: [{ barcode }, { ci: barcode }],
        deleted_at: null
      },
      include: { role: true, student_profile: { include: { enrollments: { where: { is_active: true }, include: { group: true, plan: true } } } } }
    });
  }

  async findByCI(ci: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { ci, deleted_at: null },
      include: { role: true }
    });
  }

  async create(data: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({ data, include: { role: true } });
  }

  async update(id: string, data: Prisma.UserUpdateInput): Promise<User> {
    return this.prisma.user.update({ where: { id }, data, include: { role: true } });
  }

  async findAll({ skip = 0, take = 50, where = {} }: { skip?: number; take?: number; where?: Prisma.UserWhereInput }): Promise<User[]> {
    return this.prisma.user.findMany({
      where: { ...where, deleted_at: null },
      skip,
      take,
      include: { role: true },
      orderBy: { created_at: 'desc' }
    });
  }

  async count(where?: Prisma.UserWhereInput): Promise<number> {
    return this.prisma.user.count({ where: { ...where, deleted_at: null } });
  }
}
