'use client';

import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import fr from '../i18n/fr.json';
import { isMuted, setMuted } from './sound';

export function SoundToggle() {
  const [muted, setMutedState] = useState(false);
  // Lu après le montage : le stockage du navigateur n'existe pas au rendu serveur.
  useEffect(() => setMutedState(isMuted()), []);
  return (
    <button
      type="button"
      onClick={() => {
        setMuted(!muted);
        setMutedState(!muted);
      }}
      aria-label={muted ? fr.signup.soundOn : fr.signup.soundOff}
      className="grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-accent-text"
    >
      {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
    </button>
  );
}
