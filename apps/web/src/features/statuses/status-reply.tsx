import { SendHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { ensureSession } from '../../shared/auth/session';
import fr from '../../shared/i18n/fr.json';
import { replyToStatus, StatusesError } from './statuses-api';

const t = fr.statuses;

type State = 'idle' | 'sending' | 'sent' | 'failed' | 'limit';

/** Le champ de réponse sous un statut : on écrit sans quitter le statut, comme sur WhatsApp. */
export function StatusReply({
  postId,
  agent,
}: Readonly<{ postId: string; agent: { slug: string; name: string } }>) {
  const [text, setText] = useState('');
  const [state, setState] = useState<State>('idle');
  // Le même identifiant au nouvel essai : le message ne part pas deux fois.
  const [clientId, setClientId] = useState(() => crypto.randomUUID());
  const label = t.reply.replace('{name}', agent.name);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const body = text.trim();
    if (!body || state === 'sending') return;
    setState('sending');
    try {
      const session = await ensureSession();
      if (!session) throw new StatusesError(401);
      await replyToStatus(session.accessToken, agent.slug, {
        clientId,
        text: body,
        statusPostId: postId,
      });
      setText('');
      setClientId(crypto.randomUUID());
      setState('sent');
    } catch (e) {
      setState(e instanceof StatusesError && e.status === 429 ? 'limit' : 'failed');
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {state === 'sent' && (
        <p role="status" className="text-center text-sm">
          {t.replySent}{' '}
          <Link href={`/chats/${agent.slug}`} className="inline-block py-3 font-semibold underline">
            {t.openChat}
          </Link>
        </p>
      )}
      {(state === 'failed' || state === 'limit') && (
        <p role="alert" className="text-center text-sm">
          {state === 'limit'
            ? fr.conversation.limitReached.replace('{name}', agent.name)
            : t.replyFailed}
        </p>
      )}
      <form onSubmit={(e) => void submit(e)} className="flex items-center gap-2">
        <input
          aria-label={label}
          placeholder={label}
          value={text}
          maxLength={2000}
          enterKeyHint="send"
          onChange={(e) => setText(e.target.value)}
          // Les flèches déplacent le curseur au lieu de changer de statut.
          onKeyDown={(e) => e.key.startsWith('Arrow') && e.stopPropagation()}
          className="h-[52px] min-w-0 flex-1 rounded-full bg-white px-5 text-base text-black placeholder:text-black/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        />
        <button
          type="submit"
          aria-label={t.send}
          disabled={!text.trim() || state === 'sending'}
          className="flex size-[52px] flex-none items-center justify-center rounded-full bg-white text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60"
        >
          <SendHorizontal aria-hidden="true" className="size-5" />
        </button>
      </form>
    </div>
  );
}
