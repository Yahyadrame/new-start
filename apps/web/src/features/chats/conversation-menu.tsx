'use client';

import type { ChatBackground } from '@newstart/shared';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@newstart/ui';
import { EllipsisVertical, Wallpaper } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { ensureSession } from '../../shared/auth/session';
import { ChatBackgroundPicker, saveChatBackground } from '../../shared/chat-background';
import fr from '../../shared/i18n/fr.json';

const t = fr.chatBackground;

/** Le menu « ⋮ » de l'en-tête. Le fond choisi ici vaut pour toutes les conversations. */
export function ConversationMenu({
  value,
  onChange,
}: {
  value: ChatBackground;
  onChange: (next: ChatBackground) => void;
}) {
  const router = useRouter();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  /** Affiche le fond tout de suite, l'enregistre, puis le retire si l'API refuse. */
  async function choose(next: ChatBackground) {
    const before = value;
    onChange(next);
    setFailed(false);
    try {
      const session = await ensureSession();
      if (!session) return router.replace('/');
      await saveChatBackground(session.accessToken, next);
    } catch {
      onChange(before);
      setFailed(true);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={trigger}
            variant="ghost"
            size="icon"
            className="ml-auto shrink-0"
            aria-label={fr.conversation.menu}
          >
            <EllipsisVertical aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem
            onSelect={() => {
              setFailed(false);
              setOpen(true);
            }}
          >
            <Wallpaper aria-hidden="true" className="size-5" />
            {t.menuItem}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-h-[90dvh] max-w-2xl overflow-y-auto"
          // La fenêtre s'ouvre depuis le menu, déjà fermé : on rend le focus au « ⋮ ».
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus();
          }}
        >
          <DialogTitle className="pr-10 font-display text-lg font-bold">{t.menuItem}</DialogTitle>
          <DialogDescription className="mt-1 mb-4 text-sm text-text-muted">
            {t.scope}
          </DialogDescription>
          <ChatBackgroundPicker value={value} onChange={choose} />
          {failed && (
            <p role="alert" className="mt-3 text-sm">
              {t.saveError}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
