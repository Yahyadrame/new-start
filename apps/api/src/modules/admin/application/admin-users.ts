import { HttpException } from '@nestjs/common';
import type {
  AdminUserItem,
  AdminUserProfile,
  AdminUsersPage,
  AdminUsersQuery,
} from '@newstart/shared';
import type { AdminJournal } from '../../../shared/journal/admin-journal.js';
import { ageBracket } from './age-bracket.js';
import { CONTACT_ORDER, maskContact } from '../../../shared/mask.js';

export const ADMIN_USERS_STORE = Symbol('ADMIN_USERS_STORE');

type Cefr = AdminUserItem['level'];

export type UserRow = {
  id: string;
  level: Cefr;
  lastActiveDay: Date | null;
  createdAt: Date;
  suspendedAt: Date | null;
  identities: { provider: string; subject: string }[];
};

/** Lit les comptes sans jamais toucher aux messages, corrections, carnets ni médias. */
export interface AdminUsersStore {
  /** `limit + 1` lignes au plus, les plus récentes d'abord, après `cursor`. */
  list(limit: number, cursor: string | undefined): Promise<UserRow[]>;
  /** Les comptes qui ont exactement cet identifiant (e-mail en minuscules ou numéro). */
  find(subject: string): Promise<UserRow[]>;
  count(): Promise<number>;
  countSuspended(): Promise<number>;
  /**
   * Suspend ou réactive le compte ; une suspension coupe aussi ses sessions.
   * `admin` : on ne suspend pas un compte de l'équipe.
   */
  setSuspended(id: string, at: Date | null): Promise<'done' | 'missing' | 'admin'>;
  /** Le compte et son activité depuis `since` ; null s'il n'existe pas. */
  profile(id: string, since: Date): Promise<ProfileRow | null>;
}

export type ProfileRow = UserRow & {
  goal: string;
  locale: string;
  countryCode: string | null;
  birthYear: number | null;
  xp: number;
  streakDays: number;
  voiceConsentAt: Date | null;
  photoConsentAt: Date | null;
  smsOptIn: boolean;
  pausedUntil: Date | null;
  activities: { day: Date; messagesSent: number; gamesPlayed: number; spokenSeconds: number }[];
};

const PAGE = 30;

const toItem = (row: UserRow): AdminUserItem => {
  const identity = CONTACT_ORDER.map((provider) =>
    row.identities.find((i) => i.provider === provider),
  ).find(Boolean);
  return {
    id: row.id,
    contact: identity ? maskContact(identity.provider, identity.subject) : null,
    level: row.level,
    lastActiveDay: row.lastActiveDay?.toISOString().slice(0, 10) ?? null,
    createdAt: row.createdAt.toISOString(),
    suspended: !!row.suspendedAt,
  };
};

/** Un e-mail se compare en minuscules ; un numéro tel quel (même règle que la connexion). */
const normalize = (q: string) => (q.includes('@') ? q.toLowerCase() : q.replace(/[\s.-]/g, ''));

const DAY_MS = 86_400_000;

export class AdminUsersService {
  constructor(
    private readonly store: AdminUsersStore,
    private readonly journal: Pick<AdminJournal, 'record'>,
  ) {}

  /** Coupe les sessions du compte et lui refuse la connexion, jusqu'à la réactivation. */
  async suspend(adminId: string, id: string, now = new Date()): Promise<void> {
    await this.change(adminId, id, now, 'Compte suspendu');
  }

  async reactivate(adminId: string, id: string): Promise<void> {
    await this.change(adminId, id, null, 'Compte réactivé');
  }

  private async change(adminId: string, id: string, at: Date | null, what: string) {
    const result = await this.store.setSuspended(id, at);
    if (result === 'missing') {
      throw new HttpException({ code: 'NOT_FOUND', message: 'Ce compte est introuvable.' }, 404);
    }
    if (result === 'admin') {
      throw new HttpException(
        { code: 'CANNOT_SUSPEND_ADMIN', message: 'Un compte de l’équipe ne se suspend pas ici.' },
        409,
      );
    }
    await this.journal.record(adminId, 'account', what, id);
  }

  async list({ q, cursor }: AdminUsersQuery): Promise<AdminUsersPage> {
    if (q) {
      const rows = await this.store.find(normalize(q));
      const items = rows.map(toItem);
      return {
        items,
        nextCursor: null,
        total: rows.length,
        suspended: items.filter((item) => item.suspended).length,
      };
    }
    const [rows, total, suspended] = await Promise.all([
      this.store.list(PAGE, cursor),
      this.store.count(),
      this.store.countSuspended(),
    ]);
    const items = rows.slice(0, PAGE).map(toItem);
    return {
      items,
      nextCursor: rows.length > PAGE ? (items.at(-1)?.id ?? null) : null,
      total,
      suspended,
    };
  }

  /** Le profil d'un compte : jamais un message, une correction, un carnet ni un média. */
  async profile(id: string, now = new Date()): Promise<AdminUserProfile> {
    const row = await this.store.profile(id, new Date(now.getTime() - 30 * DAY_MS));
    if (!row) {
      throw new HttpException({ code: 'NOT_FOUND', message: 'Ce compte est introuvable.' }, 404);
    }
    return {
      ...toItem(row),
      goal: row.goal,
      locale: row.locale,
      countryCode: row.countryCode,
      ageBracket: ageBracket(row.birthYear, now),
      xp: row.xp,
      streakDays: row.streakDays,
      consents: { voice: !!row.voiceConsentAt, photo: !!row.photoConsentAt, sms: row.smsOptIn },
      paused: !!row.pausedUntil && row.pausedUntil > now,
      days: row.activities.map((a) => ({
        day: a.day.toISOString().slice(0, 10),
        messages: a.messagesSent,
        games: a.gamesPlayed,
        spokenSeconds: a.spokenSeconds,
      })),
    };
  }
}
