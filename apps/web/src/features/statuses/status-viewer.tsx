'use client';

import type { StatusListItem } from '@newstart/shared';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@newstart/ui';
import Link from 'next/link';
import { useEffect, useState, type KeyboardEvent } from 'react';
import { ContactAvatar } from '../../shared/avatar/contact-avatar';
import fr from '../../shared/i18n/fr.json';
import { CLOSE_DISTANCE, useSwipeDown } from './use-swipe-down';

const t = fr.statuses;

// Fonds de la maquette : le texte blanc y garde un contraste d'au moins 4,5:1.
const BACKGROUNDS = ['#8F6208', '#2F7D4F', '#B8323D', '#2F6FB3', '#8E2F52'] as const;

/** Le même contact a toujours la même couleur. */
export function backgroundOf(slug: string): string {
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return BACKGROUNDS[hash % BACKGROUNDS.length] ?? BACKGROUNDS[0];
}

type Props = Readonly<{
  /** Les statuts à parcourir, dans l'ordre, figés à l'ouverture. */
  queue: StatusListItem[];
  start: number;
  onClose: () => void;
  /** Appelé quand un statut s'affiche, pour le noter comme vu. */
  onSeen: (postId: string) => void;
}>;

/** Écran 18 : un statut en plein écran, comme sur WhatsApp, avec « Répondre » vers la discussion. */
export function StatusViewer({ queue, start, onClose, onSeen }: Props) {
  const [index, setIndex] = useState(start);
  const swipe = useSwipeDown(onClose);
  const current = queue[index];
  const postId = current?.postId;

  useEffect(() => {
    if (postId) onSeen(postId);
  }, [postId, onSeen]);

  if (!current) return null;
  const { agent } = current;
  const go = (to: number) => (to >= queue.length ? onClose() : setIndex(Math.max(0, to)));
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(index + 1);
    if (e.key === 'ArrowLeft') go(index - 1);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onKeyDown={onKeyDown}
        {...swipe.handlers}
        style={{
          backgroundColor: backgroundOf(agent.slug),
          transform: swipe.dy ? `translateY(${swipe.dy}px)` : undefined,
          opacity: swipe.dy ? 1 - Math.min(swipe.dy / (CLOSE_DISTANCE * 3), 0.5) : undefined,
          transition: swipe.dragging ? 'none' : 'transform 200ms ease-out, opacity 200ms ease-out',
        }}
        // Plein écran : on écrase la largeur et le centrage du dialogue (`w-[calc(100%-2rem)]`, `top-1/2`).
        className="inset-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 touch-none flex-col gap-0 rounded-none border-0 p-0 text-white"
      >
        <DialogTitle className="sr-only">{agent.name}</DialogTitle>
        <DialogDescription className="sr-only">
          {t.position.replace('{n}', String(index + 1)).replace('{total}', String(queue.length))}
        </DialogDescription>
        <div aria-hidden="true" className="flex gap-1.5 px-4 pt-3.5">
          {queue.map((s, i) => (
            <span
              key={s.postId}
              className={`h-[3px] flex-1 rounded-full ${i <= index ? 'bg-white' : 'bg-white/35'}`}
            />
          ))}
        </div>
        <header className="flex items-center gap-3 px-4 pt-3 pr-16">
          <ContactAvatar slug={agent.slug} name={agent.name} className="size-10" />
          <div className="flex flex-col gap-0.5">
            <span className="flex items-center gap-2 text-base font-semibold">
              {agent.name}
              <span className="rounded-full border border-white px-1.5 py-0.5 text-[10px] font-bold tracking-[0.06em]">
                {t.aiBadge}
              </span>
            </span>
            <span className="text-[13px]">{t.today}</span>
          </div>
        </header>
        <div className="relative flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
          <p className="text-xs font-semibold tracking-[0.08em] uppercase">{current.headline}</p>
          <p lang="en" className="font-display text-[32px] leading-[1.3] font-bold text-balance">
            {current.bodyEn}
          </p>
          <p className="text-base">
            <span className="sr-only">{t.translation} : </span>
            {current.bodyFr}
          </p>
          <button
            type="button"
            aria-label={t.previous}
            disabled={index === 0}
            onClick={() => go(index - 1)}
            className="absolute inset-y-0 left-0 w-1/3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
          />
          <button
            type="button"
            aria-label={t.next}
            onClick={() => go(index + 1)}
            className="absolute inset-y-0 right-0 w-2/3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
          />
        </div>
        <div className="px-4 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
          <Link
            href={`/chats/${agent.slug}`}
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-white text-[15px] font-semibold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {t.reply.replace('{name}', agent.name)}
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
