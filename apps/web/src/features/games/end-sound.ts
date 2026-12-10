let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context;
}

// iPhone : le son ne se débloque que pendant un toucher, et la fin d'une partie peut venir du chrono.
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => void audio(), { once: true });
}

/** Petite fanfare de fin de partie (do, mi, sol, do), synthétisée : aucun fichier à charger. */
export function playEndSound() {
  const ctx = audio();
  if (!ctx) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
    const at = ctx.currentTime + i * 0.11;
    const note = ctx.createOscillator();
    const volume = ctx.createGain();
    note.type = 'triangle';
    note.frequency.value = frequency;
    volume.gain.setValueAtTime(0.18, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.35);
    note.connect(volume).connect(ctx.destination);
    note.start(at);
    note.stop(at + 0.35);
  });
}
