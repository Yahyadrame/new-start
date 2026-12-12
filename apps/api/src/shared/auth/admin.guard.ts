import {
  HttpException,
  Inject,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { AuthedRequest } from './access.guard.js';

/** Ce que la garde attend de la base : le compte est-il administrateur ? */
export const ADMIN_LOOKUP = Symbol('ADMIN_LOOKUP');
export type AdminLookup = { isAdmin(userId: string): Promise<boolean> };

/**
 * Réserve une route aux administrateurs. À placer après `AccessGuard`, qui pose `userId` :
 * `@UseGuards(AccessGuard, AdminGuard)`.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(@Inject(ADMIN_LOOKUP) private readonly lookup: AdminLookup) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const userId = ctx.switchToHttp().getRequest<AuthedRequest>().userId ?? '';
    if (!userId || !(await this.lookup.isAdmin(userId))) {
      throw new HttpException(
        { code: 'FORBIDDEN', message: "Cette page est réservée à l'équipe." },
        403,
      );
    }
    return true;
  }
}
