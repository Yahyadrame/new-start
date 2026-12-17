import { describe, expect, it } from 'vitest';
import { codeAt, stepOf } from './totp.js';
import { MAX_FAILURES, TwoFactor, type TwoFactorRow, type TwoFactorStore } from './two-factor.js';

const KEY = 'k'.repeat(32);
const now = new Date('2026-12-17T10:00:00Z');
const later = (ms: number) => new Date(now.getTime() + ms);

const memory = () => {
  const rows = new Map<string, TwoFactorRow>();
  const store: TwoFactorStore = {
    get: async (id) => rows.get(id) ?? null,
    put: async (id, row) => void rows.set(id, row),
    remove: async (id) => void rows.delete(id),
  };
  return { rows, store };
};

/** Un compte déjà réglé : on rend le secret pour fabriquer des codes. */
const enabled = async (required = false) => {
  const { rows, store } = memory();
  const service = new TwoFactor(store, KEY, required);
  const { secret } = await service.begin('a1');
  await service.confirm('a1', codeAt(secret, stepOf(now)), now);
  return { rows, service, secret };
};

describe('TwoFactor : réglage', () => {
  it('prépare un secret chiffré et une adresse otpauth, sans rien activer', async () => {
    const { rows, store } = memory();
    const { secret, otpauthUrl } = await new TwoFactor(store, KEY, false).begin('a1');
    expect(otpauthUrl).toContain(`secret=${secret}`);
    expect(rows.get('a1')?.secret).not.toContain(secret);
    expect(rows.get('a1')?.confirmedAt).toBeNull();
  });

  it('refuse sans clé, ou quand elle est déjà active', async () => {
    await expect(new TwoFactor(memory().store, undefined, false).begin('a1')).rejects.toMatchObject(
      {
        status: 503,
      },
    );
    const { service } = await enabled();
    await expect(service.begin('a1')).rejects.toMatchObject({ status: 409 });
  });

  it('active avec un bon premier code, pas avec un mauvais', async () => {
    const { store } = memory();
    const service = new TwoFactor(store, KEY, false);
    const { secret } = await service.begin('a1');
    await expect(service.confirm('a1', '000000', now)).rejects.toMatchObject({ status: 400 });
    expect((await service.status('a1', now)).enabled).toBe(false);
    await service.confirm('a1', codeAt(secret, stepOf(now)), now);
    expect(await service.status('a1', now)).toEqual({
      enabled: true,
      verified: true,
      required: false,
    });
    await expect(service.confirm('b2', '123456', now)).rejects.toMatchObject({ status: 409 });
  });
});

describe('TwoFactor : connexion', () => {
  it('sans réglage, la console est ouverte sauf si la double authentification est exigée', async () => {
    const { store } = memory();
    expect(await new TwoFactor(store, KEY, false).isCleared('a1', now)).toBe(true);
    expect(await new TwoFactor(store, KEY, true).isCleared('a1', now)).toBe(false);
  });

  it('ferme la console au bout de 8 heures et la rouvre avec un nouveau code', async () => {
    const { service, secret } = await enabled();
    expect(await service.isCleared('a1', later(7 * 3_600_000))).toBe(true);
    const night = later(9 * 3_600_000);
    expect(await service.isCleared('a1', night)).toBe(false);
    await service.verify('a1', codeAt(secret, stepOf(night)), night);
    expect(await service.isCleared('a1', night)).toBe(true);
  });

  it('un code ne sert qu’une fois', async () => {
    const { service, secret } = await enabled();
    const code = codeAt(secret, stepOf(now));
    await expect(service.verify('a1', code, now)).rejects.toMatchObject({
      status: 400,
    });
    const next = later(30_000);
    await service.verify('a1', codeAt(secret, stepOf(next)), next);
  });

  it('bloque 15 minutes après 5 essais ratés, même avec le bon code', async () => {
    const { service, secret } = await enabled();
    for (let i = 0; i < MAX_FAILURES; i++) {
      await expect(service.verify('a1', '000000', later(60_000))).rejects.toMatchObject({
        status: 400,
      });
    }
    const good = codeAt(secret, stepOf(later(120_000)));
    await expect(service.verify('a1', good, later(120_000))).rejects.toMatchObject({ status: 429 });
    const after = later(17 * 60_000);
    await service.verify('a1', codeAt(secret, stepOf(after)), after);
  });

  it('refuse la connexion d’un compte sans réglage', async () => {
    await expect(
      new TwoFactor(memory().store, KEY, false).verify('a1', '123456', now),
    ).rejects.toMatchObject({
      status: 409,
    });
  });
});

describe('TwoFactor : retrait', () => {
  it('exige un code valide puis efface le secret', async () => {
    const { rows, service, secret } = await enabled();
    await expect(service.disable('a1', '000000', later(60_000))).rejects.toMatchObject({
      status: 400,
    });
    expect(rows.has('a1')).toBe(true);
    const at = later(60_000);
    await service.disable('a1', codeAt(secret, stepOf(at)), at);
    expect(rows.has('a1')).toBe(false);
  });
});
