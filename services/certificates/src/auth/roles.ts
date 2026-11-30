import { AuthGuard } from '@nestjs/passport';

export interface AuthUser {
  userId: string;
  email: string;
  name: string;
  role: string;
}

export const JwtAuthGuard = AuthGuard('jwt');