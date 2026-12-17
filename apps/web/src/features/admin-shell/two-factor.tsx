'use client';

import type { TwoFactorSetup as Setup, TwoFactorStatus } from '@newstart/shared';
import { Button, Input } from '@newstart/ui';
import { type FormEvent, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { postAdmin } from './stats-api';

const t = fr.adminShell.security;
const card = 'rounded-2xl border border-line bg-surface-1 p-4';

/** Faut-il demander un code (ou un réglage) avant d'ouvrir la console ? */
export const needsTwoFactor = (status: Partial<TwoFactorStatus>) =>
  status.enabled === true ? status.verified === false : status.required === true;

const messageFor = (error: string) => (t.errors as Record<string, string>)[error] ?? t.errors.other;

/** Le champ du code à 6 chiffres et son bouton. `send` rend le code d'erreur de l'API ou null. */
function CodeForm({
  label,
  submit,
  send,
}: {
  label: string;
  submit: string;
  send: (code: string) => Promise<string | null>;
}) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(await send(code));
    setBusy(false);
    setCode('');
  };
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {label}
        <Input
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="max-w-40 text-center font-display text-xl tracking-widest"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {messageFor(error)}
        </p>
      )}
      <Button type="submit" disabled={busy || code.length !== 6} className="self-start">
        {submit}
      </Button>
    </form>
  );
}

/** Écran affiché à la place de la console tant que le code de l'application n'a pas été donné. */
export function TwoFactorGate({
  status,
  onDone,
}: {
  status: Partial<TwoFactorStatus>;
  onDone: () => void;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className={`${card} flex w-full max-w-sm flex-col gap-4`}>
        <h1 className="font-display text-xl font-bold">{t.gateTitle}</h1>
        {status.enabled ? (
          <CodeForm
            label={t.codeLabel}
            submit={t.verify}
            send={async (code) => {
              const { error } = await postAdmin('security/verify', { code });
              if (!error) onDone();
              return error;
            }}
          />
        ) : (
          <TwoFactorSetup onChange={onDone} />
        )}
      </div>
    </main>
  );
}

/** Active ou retire la double authentification du compte connecté. */
export function TwoFactorSetup({
  enabled = false,
  onChange,
}: {
  enabled?: boolean;
  onChange: () => void;
}) {
  const [setup, setSetup] = useState<Setup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);

  if (enabled) {
    return (
      <section className={card}>
        <h2 className="font-display font-semibold">{t.title}</h2>
        <p className="mt-1 text-text-muted">{t.on}</p>
        {removing ? (
          <div className="mt-3">
            <CodeForm
              label={t.codeLabel}
              submit={t.remove}
              send={async (code) => {
                const { error: failed } = await postAdmin('security/disable', { code });
                if (!failed) onChange();
                return failed;
              }}
            />
          </div>
        ) : (
          <Button variant="outline" className="mt-3" onClick={() => setRemoving(true)}>
            {t.remove}
          </Button>
        )}
      </section>
    );
  }

  const begin = async () => {
    const { data, error: failed } = await postAdmin<Setup>('security/setup', {});
    setError(failed);
    setSetup(data);
  };

  return (
    <section className={card}>
      <h2 className="font-display font-semibold">{t.title}</h2>
      <p className="mt-1 text-text-muted">{t.intro}</p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {messageFor(error)}
        </p>
      )}
      {setup ? (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-sm">{t.keyIntro}</p>
          <code className="w-fit rounded-lg bg-surface-2 px-3 py-2 font-mono text-sm tracking-wider break-all">
            {setup.secret}
          </code>
          <a href={setup.otpauthUrl} className="w-fit text-sm underline">
            {t.openApp}
          </a>
          <CodeForm
            label={t.firstCode}
            submit={t.confirm}
            send={async (code) => {
              const { error: failed } = await postAdmin('security/confirm', { code });
              if (!failed) onChange();
              return failed;
            }}
          />
        </div>
      ) : (
        <Button className="mt-3" onClick={begin}>
          {t.activate}
        </Button>
      )}
    </section>
  );
}
