import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY, ROLES_KEY, IS_PUBLIC_KEY } from '../decorators/auth.decorators';
import { AuthenticatedContext } from '../services/geography-scope.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest();
    const user = request.user as AuthenticatedContext | undefined;
    if (!user) {
      throw new ForbiddenException('Missing authenticated user context');
    }

    if (user.roles.includes('SUPER_ADMIN')) {
      return true;
    }

    if (requiredRoles && requiredRoles.length > 0) {
      const hasRole = requiredRoles.some((r) => user.roles.includes(r as never));
      if (!hasRole) {
        throw new ForbiddenException(`Requires one of roles: ${requiredRoles.join(', ')}`);
      }
    }

    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasPerm = requiredPermissions.every((p) => user.permissions.includes(p));
      if (!hasPerm) {
        throw new ForbiddenException(`Missing required permission: ${requiredPermissions.join(', ')}`);
      }
    }

    return true;
  }
}
