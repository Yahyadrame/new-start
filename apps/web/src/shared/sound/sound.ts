const KEY = 'ns-muted';
let context: AudioContext | undefined;

export const isMuted = () => localStorage.getItem(KEY) === '1';
export const setMuted = (muted: boolean) => {
  localStorage.setItem(KEY, muted ? '1' : '0');
  if (muted) window.speechSynthesis?.cancel();
};

/** Le contexte audio de toute l'appli : un seul, réveillé s'il dort. */
export function audioContext(): AudioContext | undefined {
  if (typeof AudioContext === 'undefined') return undefined;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context;
}

// iPhone : le son ne se débloque que pendant un toucher, et un son peut venir d'un chrono.
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => void audioContext(), { once: true });
}

function chime(notes: number[]) {
  const audio = audioContext();
  if (!audio) return;
  notes.forEach((hz, i) => {
    const note = audio.createOscillator();
    const volume = audio.createGain();
    const at = audio.currentTime + i * 0.09;
    note.frequency.value = hz;
    volume.gain.setValueAtTime(0.12, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
    note.connect(volume).connect(audio.destination);
    note.start(at);
    note.stop(at + 0.2);
  });
}

/** Lit une phrase avec la voix anglaise de l'appareil. Demandée par un bouton : ignore le son coupé. */
export function speak(text: string) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

/** Petit son de validation, puis le mot lu. */
export function playPick(word: string) {
  if (isMuted()) return;
  chime([660, 880]);
  speak(word);
}

/** Son du verdict : montant si c'est juste, grave sinon. */
export function playVerdict(correct: boolean) {
  if (!isMuted()) chime(correct ? [660, 880, 1175] : [330, 220]);
}
