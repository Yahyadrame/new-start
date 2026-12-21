const KEY = 'ns-muted';
let context: AudioContext | undefined;

export const isMuted = () => localStorage.getItem(KEY) === '1';
export const setMuted = (muted: boolean) => {
  localStorage.setItem(KEY, muted ? '1' : '0');
  if (muted) stopSpeaking();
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

/** La voix de l'appareil ; absente sur le serveur et certains navigateurs. */
export const speechVoice = () =>
  typeof window === 'undefined' ? undefined : (window.speechSynthesis ?? undefined);

export const stopSpeaking = () => speechVoice()?.cancel();

/** La liste des voix arrive en retard sur certains appareils : vide, on suppose l'anglais présent. */
export function hasEnglishVoice() {
  const device = speechVoice();
  if (!device) return false;
  const voices = device.getVoices?.() ?? [];
  return voices.length === 0 || voices.some((v) => v.lang.startsWith('en'));
}

/**
 * Seule façon de faire parler la voix de l'appareil, en anglais. Coupe la phrase en cours.
 * Demandée par un bouton : ignore le son coupé.
 */
export function speak(
  text: string,
  {
    rate = 0.9,
    voice,
    onEnd,
    onError,
  }: {
    rate?: number;
    voice?: SpeechSynthesisVoice | undefined;
    onEnd?: () => void;
    onError?: () => void;
  } = {},
) {
  const device = speechVoice();
  if (!device) return;
  device.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voice?.lang ?? 'en-US';
  utterance.rate = rate;
  if (voice) utterance.voice = voice;
  if (onEnd) utterance.onend = onEnd;
  if (onError) utterance.onerror = onError;
  device.speak(utterance);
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
