import { useEffect, useRef, useState } from 'react';
import { getSession } from '../auth/session';
import fr from '../i18n/fr.json';
import {
  getPhotoConsent,
  PHOTO_DECLINED_KEY,
  setPhotoConsent,
} from '../voice-consent/voice-consent-api';
import { VoiceConsentDialog } from '../voice-consent/voice-consent-dialog';

// Le stockage peut être bloqué (navigation privée) : la question sera alors reposée.
const hasDeclined = () => {
  try {
    return localStorage.getItem(PHOTO_DECLINED_KEY) === getSession()?.user.id;
  } catch {
    return false;
  }
};
const rememberDecline = () => {
  try {
    localStorage.setItem(PHOTO_DECLINED_KEY, getSession()?.user.id ?? '');
  } catch {
    // Rien à retenir sans stockage.
  }
};

/**
 * L'accord à la lecture des photos, demandé avant la première. La photo part dans tous les cas :
 * `ask` attend seulement le choix, et ne rejette jamais. `dialog` est à placer dans l'écran.
 */
export function usePhotoConsent(token: () => string) {
  const [open, setOpen] = useState(false);
  const granted = useRef(false);
  const pending = useRef<Promise<void> | null>(null);
  const release = useRef<(() => void) | null>(null);

  // L'écran se ferme sans réponse : la photo part quand même, sans accord.
  useEffect(() => () => release.current?.(), []);

  const check = async () => {
    if (granted.current || hasDeclined()) return;
    try {
      const accepted = await getPhotoConsent(token());
      if (accepted === null) return;
      granted.current = accepted;
    } catch {
      return;
    }
    if (granted.current) return;
    await new Promise<void>((resolve) => {
      release.current = resolve;
      setOpen(true);
    });
  };

  /** Deux photos à la suite attendent la même réponse. */
  const ask = () => (pending.current ??= check().finally(() => (pending.current = null)));

  const close = () => {
    setOpen(false);
    release.current?.();
  };

  const accept = async () => {
    setOpen(false);
    try {
      // La photo ne part qu'une fois l'accord enregistré, pour que l'API la lise.
      await setPhotoConsent(token(), true);
      granted.current = true;
    } catch {
      // Pas d'accord enregistré : la photo part sans être lue, et la question reviendra.
    }
    release.current?.();
  };

  const dialog = (
    <VoiceConsentDialog
      texts={fr.conversation.photoConsent}
      open={open}
      onAccept={() => void accept()}
      onDecline={() => {
        rememberDecline();
        close();
      }}
      onDismiss={close}
    />
  );

  return { ask, dialog };
}
