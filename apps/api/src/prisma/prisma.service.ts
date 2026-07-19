import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
    this.enableSoftDelete();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  // Soft delete middleware
  enableSoftDelete() {
    const softDeleteModels = ['User', 'AcademyPlan', 'AcademyGroup', 'AcademyStudent', 'AcademyEnrollment'];

    this.$use(async (params, next) => {
      // Transform deletes into soft-deletes
      if (params.action === 'delete') {
        params.action = 'update';
        params.args.data = { deleted_at: new Date() };
      }
      if (params.action === 'deleteMany') {
        params.action = 'updateMany';
        params.args.data = { deleted_at: new Date() };
      }

      // Filter out soft-deleted records on reads
      if (['findUnique', 'findMany', 'findFirst', 'count'].includes(params.action)) {
        if (params.model && softDeleteModels.includes(params.model)) {
          if (!params.args) params.args = {};
          if (!params.args.where) params.args.where = {};
          if (params.args.where.deleted_at === undefined) {
            params.args.where.deleted_at = null;
          }
        }
      }

      return next(params);
    });
  }
}
