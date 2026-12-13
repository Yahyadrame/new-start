const KEY = 'ns-muted';
let context: AudioContext | undefined;

export const isMuted = () => localStorage.getItem(KEY) === '1';
export const setMuted = (muted: boolean) => {
  localStorage.setItem(KEY, muted ? '1' : '0');
  if (muted) window.speechSynthesis?.cancel();
};

function chime(notes: number[]) {
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  const audio = context;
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

/** Petit son de validation, puis le mot lu avec la voix anglaise de l'appareil. */
export function playPick(word: string) {
  if (isMuted()) return;
  chime([660, 880]);
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}
