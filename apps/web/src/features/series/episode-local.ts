export type LocalMarks = { started: boolean; canFinish: boolean };

const key = (id: string) => `ns-series-${id}`;

/** Avancée d'un épisode gardée sur l'appareil (NS-403). Sans stockage, rien n'est marqué. */
export function readLocal(id: string): LocalMarks {
  try {
    const saved = JSON.parse(localStorage.getItem(key(id)) ?? '{}') as Partial<LocalMarks> | null;
    return { started: saved?.started === true, canFinish: saved?.canFinish === true };
  } catch {
    return { started: false, canFinish: false };
  }
}

export function markLocal(id: string, mark: keyof LocalMarks): void {
  try {
    localStorage.setItem(key(id), JSON.stringify({ ...readLocal(id), [mark]: true }));
  } catch {
    // Stockage refusé (navigation privée) : l'écran garde la marque le temps de la visite.
  }
}
