import { HttpException } from '@nestjs/common';
import { open, seal } from './secret-box.js';
import { matchStep, newSecret } from './totp.js';

export const TWO_FACTOR_STORE = Symbol('TWO_FACTOR_STORE');

export type TwoFactorRow = {
  /** Secret chiffré (voir secret-box). */
  secret: string;
  /** Rempli quand un premier code valide a prouvé que l'application est bien réglée. */
  confirmedAt: Date | null;
  failures: number;
  lockedUntil: Date | null;
  /** Dernier pas accepté : un code ne sert qu'une fois. */
  lastStep: number;
  verifiedUntil: Date | null;
};

export interface TwoFactorStore {
  get(userId: string): Promise<TwoFactorRow | null>;
  put(userId: string, row: TwoFactorRow): Promise<void>;
  remove(userId: string): Promise<void>;
}

export const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60_000;
/** ponytail: la vérification vaut pour le compte, pas pour un appareil ; la lier à la session si plusieurs admins. */
const VERIFIED_MS = 8 * 3_600_000;

const fail = (status: number, code: string, message: string) =>
  new HttpException({ code, message }, status);

export type TwoFactorStatus = { enabled: boolean; verified: boolean; required: boolean };

export class TwoFactor {
  constructor(
    private readonly store: TwoFactorStore,
    /** Sans clé, aucun secret ne peut être gardé : le réglage est indisponible. */
    private readonly key: string | undefined,
    private readonly required: boolean,
  ) {}

  async status(userId: string, now = new Date()): Promise<TwoFactorStatus> {
    const row = await this.store.get(userId);
    const enabled = !!row?.confirmedAt;
    return {
      enabled,
      verified: enabled && !!row.verifiedUntil && row.verifiedUntil > now,
      required: this.required,
    };
  }

  /** Vrai si la personne peut utiliser la console : pas de double authentification à passer, ou déjà passée. */
  async isCleared(userId: string, now = new Date()): Promise<boolean> {
    const { enabled, verified, required } = await this.status(userId, now);
    return enabled ? verified : !required;
  }

  /** Prépare le réglage : un secret à saisir dans l'application de codes, pas encore actif. */
  async begin(userId: string): Promise<{ secret: string; otpauthUrl: string }> {
    const key = this.needKey();
    if ((await this.store.get(userId))?.confirmedAt) {
      throw fail(409, 'TWO_FACTOR_ALREADY', 'La double authentification est déjà active.');
    }
    const secret = newSecret();
    await this.store.put(userId, {
      secret: seal(key, secret),
      confirmedAt: null,
      failures: 0,
      lockedUntil: null,
      lastStep: 0,
      verifiedUntil: null,
    });
    const label = encodeURIComponent('New Start (administration)');
    return { secret, otpauthUrl: `otpauth://totp/${label}?secret=${secret}&issuer=New%20Start` };
  }

  /** Premier code : active la double authentification et ouvre la session. */
  async confirm(userId: string, code: string, now = new Date()): Promise<void> {
    const row = await this.store.get(userId);
    if (!row || row.confirmedAt) throw fail(409, 'TWO_FACTOR_NOT_PENDING', 'Rien à confirmer.');
    await this.check(userId, row, code, now, { confirmedAt: now });
  }

  /** Code de connexion : ouvre la console pour 8 heures. */
  async verify(userId: string, code: string, now = new Date()): Promise<void> {
    const row = await this.store.get(userId);
    if (!row?.confirmedAt) throw fail(409, 'TWO_FACTOR_NOT_ENABLED', 'Elle n’est pas activée.');
    await this.check(userId, row, code, now, {});
  }

  /** Coupe la double authentification ; demande un code valide pour qu'un jeton volé ne suffise pas. */
  async disable(userId: string, code: string, now = new Date()): Promise<void> {
    await this.verify(userId, code, now);
    await this.store.remove(userId);
  }

  private needKey() {
    if (!this.key) {
      throw fail(503, 'TWO_FACTOR_UNAVAILABLE', 'La double authentification n’est pas configurée.');
    }
    return this.key;
  }

  private async check(
    userId: string,
    row: TwoFactorRow,
    code: string,
    now: Date,
    patch: Partial<TwoFactorRow>,
  ) {
    const key = this.needKey();
    if (row.lockedUntil && row.lockedUntil > now) {
      throw fail(429, 'TWO_FACTOR_LOCKED', 'Trop d’essais. Réessayez dans quelques minutes.');
    }
    const step = matchStep(open(key, row.secret), code, now);
    if (step === null || step <= row.lastStep) {
      const failures = row.failures + 1;
      const locked = failures >= MAX_FAILURES;
      await this.store.put(userId, {
        ...row,
        failures: locked ? 0 : failures,
        lockedUntil: locked ? new Date(now.getTime() + LOCK_MS) : null,
      });
      throw fail(400, 'TWO_FACTOR_INVALID', 'Ce code n’est pas bon.');
    }
    await this.store.put(userId, {
      ...row,
      ...patch,
      failures: 0,
      lockedUntil: null,
      lastStep: step,
      verifiedUntil: new Date(now.getTime() + VERIFIED_MS),
    });
  }
}
