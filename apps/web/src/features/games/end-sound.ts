import { audioContext, isMuted } from '../../shared/sound/sound';

/** Petite fanfare de fin de partie (do, mi, sol, do), synthétisée : aucun fichier à charger. Muette si le son est coupé. */
export function playEndSound() {
  if (isMuted()) return;
  const ctx = audioContext();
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
