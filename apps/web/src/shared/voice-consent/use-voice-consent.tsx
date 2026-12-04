import { useCallback, useRef, useState } from 'react';
import { getVoiceConsent, setVoiceConsent } from './voice-consent-api';
import { VoiceConsentDialog } from './voice-consent-dialog';

type Texts = Parameters<typeof VoiceConsentDialog>[0]['texts'];

/**
 * L'accord aux enregistrements vocaux, demandé avant le premier vocal. `ensure` dit si on peut
 * enregistrer ; il ouvre au besoin la fenêtre `dialog`, à placer dans l'écran.
 */
export function useVoiceConsent(token: () => string, texts: Texts) {
  const granted = useRef(false);
  const waiting = useRef<((accepted: boolean) => void) | null>(null);
  const [open, setOpen] = useState(false);

  const answer = (accepted: boolean) => {
    setOpen(false);
    waiting.current?.(accepted);
    waiting.current = null;
  };

  const ensure = async () => {
    if (granted.current || (await getVoiceConsent(token()))) {
      granted.current = true;
      return true;
    }
    setOpen(true);
    if (!(await new Promise<boolean>((resolve) => (waiting.current = resolve)))) return false;
    await setVoiceConsent(token(), true);
    granted.current = true;
    return true;
  };

  const dialog = (
    <VoiceConsentDialog
      texts={texts}
      open={open}
      onAccept={() => answer(true)}
      onDecline={() => answer(false)}
    />
  );

  /** L'API dit que l'accord manque : la prochaine demande retournera le vérifier. */
  const forget = useCallback(() => {
    granted.current = false;
  }, []);

  return { ensure, forget, dialog };
}
