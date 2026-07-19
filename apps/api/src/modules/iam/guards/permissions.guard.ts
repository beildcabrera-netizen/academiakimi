import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>('permissions', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user?.permissions) return false;

    const userPermissions = user.permissions as Record<string, string[]>;
    
    // Verificar si tiene alguno de los permisos requeridos
    const hasPermission = requiredPermissions.some(perm => {
      const [module, action] = perm.split(':');
      return userPermissions[module]?.includes(action) || userPermissions[module]?.includes('*');
    });

    if (!hasPermission) {
      throw new ForbiddenException('No tienes permisos para realizar esta acción');
    }

    return true;
  }
}
