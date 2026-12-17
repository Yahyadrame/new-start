import {
  HttpException,
  SetMetadata,
  Inject,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { AuthedRequest } from './access.guard.js';

/** Ce que la garde attend de la base : le compte est-il administrateur ? */
export const ADMIN_LOOKUP = Symbol('ADMIN_LOOKUP');
export type AdminLookup = {
  isAdmin(userId: string): Promise<boolean>;
  /** Faux si la double authentification est réglée (ou exigée) et pas encore passée. */
  twoFactorCleared?(userId: string): Promise<boolean>;
  /** Vrai si la double authentification du compte est active (réglée et confirmée). */
  twoFactorEnrolled?(userId: string): Promise<boolean>;
};

const SKIP_TWO_FACTOR = 'skipTwoFactor';
const REQUIRE_TWO_FACTOR = 'requireTwoFactor';
/** Pour les routes qui montrent des données personnelles : la double authentification doit être active. */
export const RequireTwoFactor = () => SetMetadata(REQUIRE_TWO_FACTOR, true);
/** Pour les routes qui servent justement à passer la double authentification. */
export const SkipTwoFactor = () => SetMetadata(SKIP_TWO_FACTOR, true);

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
    if (
      Reflect.getMetadata(REQUIRE_TWO_FACTOR, ctx.getClass()) &&
      this.lookup.twoFactorEnrolled &&
      !(await this.lookup.twoFactorEnrolled(userId))
    ) {
      throw new HttpException(
        {
          code: 'TWO_FACTOR_SETUP',
          message: 'Activez la double authentification dans les réglages pour voir cette page.',
        },
        403,
      );
    }
    const skip = Reflect.getMetadata(SKIP_TWO_FACTOR, ctx.getClass());
    if (!skip && this.lookup.twoFactorCleared && !(await this.lookup.twoFactorCleared(userId))) {
      throw new HttpException(
        { code: 'TWO_FACTOR_REQUIRED', message: 'Entrez le code de votre application.' },
        403,
      );
    }
    return true;
  }
}
