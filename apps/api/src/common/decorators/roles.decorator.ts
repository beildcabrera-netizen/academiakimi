import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const RequirePermissions = (...permissions: string[]) => SetMetadata('permissions', permissions);
