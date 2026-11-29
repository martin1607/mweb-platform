import {
  applyDecorators,
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

export interface AuthUser {
  userId: string;
  email: string;
  role: string;
}

export const Roles = (...roles: string[]) => SetMetadata('roles', roles);

export const JwtAuthGuard = AuthGuard('jwt');

/** Deja pasar sin token; si hay token válido, llena req.user. Si no, req.user = null. */
@Injectable()
export class OptionalJwtGuard extends AuthGuard('jwt') {
  handleRequest(_err: any, user: any) {
    return user || null;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(ctx: ExecutionContext) {
    const roles = this.reflector.get<string[]>('roles', ctx.getHandler());
    if (!roles) return true;
    const { user } = ctx.switchToHttp().getRequest();
    return roles.includes(user?.role);
  }
}

/** Atajo: exige sesión y rol instructor o admin. */
export const Staff = () =>
  applyDecorators(UseGuards(JwtAuthGuard, RolesGuard), Roles('instructor', 'admin'));