export type AdminWordItem = {
  id: number;
  text: string;
  translation: string;
  week: number;
  stress: string | null;
};

export type AdminExpressionItem = {
  id: number;
  text: string;
  meaningFr: string;
  situation: string;
  register: string;
  week: number;
};

/** Une page de mots ou d'expressions du noyau, avec le total qui correspond à la recherche. */
export type AdminContentPage<T> = { items: T[]; nextCursor: number | null; total: number };

export type AdminEpisodeItem = {
  id: string;
  title: string;
  /** Élèves qui l'ont terminé. */
  completed: number;
  /** Part des inscrits qui l'ont terminé, de 0 à 1. */
  rate: number;
};
