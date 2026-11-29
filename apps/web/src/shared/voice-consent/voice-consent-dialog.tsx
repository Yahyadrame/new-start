import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from '@newstart/ui';
import { useRef } from 'react';

/**
 * Écran dédié à un consentement (docs/11-securite-donnees.md) : les vocaux, la lecture des photos.
 * Fermer vaut refuser, sauf si `onDismiss` distingue les deux.
 */
export function VoiceConsentDialog({
  texts,
  open,
  onAccept,
  onDecline,
  onDismiss = onDecline,
}: Readonly<{
  /** Chaque usage explique ce qu'il fait de la donnée. */
  texts: { title: string; body: string; accept: string; decline: string };
  open: boolean;
  onAccept: () => void;
  onDecline: () => void;
  /** Échap, bouton « Fermer » ou toucher en dehors. */
  onDismiss?: () => void;
}>) {
  const opener = useRef<HTMLElement | null>(null);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onDismiss()}>
      {/* Sans déclencheur Radix, la fermeture perdrait le focus : on le rend à qui l'avait. */}
      <DialogContent
        onOpenAutoFocus={() => {
          opener.current = document.activeElement as HTMLElement | null;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          opener.current?.focus();
        }}
      >
        <DialogTitle className="font-display text-2xl font-bold">{texts.title}</DialogTitle>
        <DialogDescription className="mt-3 text-[15px] text-text-muted">
          {texts.body}
        </DialogDescription>
        <div className="mt-6 flex flex-col gap-2.5">
          <Button size="lg" onClick={onAccept}>
            {texts.accept}
          </Button>
          <Button size="lg" variant="outline" onClick={onDecline}>
            {texts.decline}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
