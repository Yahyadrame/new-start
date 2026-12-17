import { Global, Module } from '@nestjs/common';
import { ENV, type Env } from '../../config/env.js';
import { PrismaTwoFactorStore } from './prisma-two-factor.store.js';
import { TWO_FACTOR_STORE, TwoFactor, type TwoFactorStore } from './two-factor.js';

// Global : la garde admin, déclarée dans chaque module qui s'en sert, retrouve le service.
@Global()
@Module({
  providers: [
    { provide: TWO_FACTOR_STORE, useClass: PrismaTwoFactorStore },
    {
      provide: TwoFactor,
      inject: [TWO_FACTOR_STORE, ENV],
      useFactory: (store: TwoFactorStore, env: Env) =>
        new TwoFactor(store, env.OTP_SECRET, env.ADMIN_2FA_REQUIRED),
    },
  ],
  exports: [TwoFactor],
})
export class TwoFactorModule {}
