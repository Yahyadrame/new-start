import { useEffect, useState } from 'react';

/**
 * Plein écran du lecteur (NS-806) : le lecteur couvre la page, et le navigateur passe aussi en plein
 * écran quand il sait le faire (pas l'iPhone).
 */
export function useFullScreen() {
  const [full, setFull] = useState(false);

  useEffect(() => {
    if (!full) return;
    void document.documentElement.requestFullscreen?.().catch(() => {});
    const close = () => setFull(false);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
    // Le geste « retour » d'Android quitte le plein écran du navigateur sans passer par nous.
    const onChange = () => !document.fullscreenElement && close();
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onChange);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, [full]);

  return [full, () => setFull((on) => !on)] as const;
}
