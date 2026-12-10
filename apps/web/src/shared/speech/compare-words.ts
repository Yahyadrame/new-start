const normalize = (word: string) =>
  word
    .toLowerCase()
    .replaceAll('’', "'")
    .replaceAll(/[^\p{L}\p{N}']/gu, '');

/** Marque les mots de la réplique retrouvés, dans l'ordre, dans ce que la transcription a entendu. */
export function compareWords(expected: string, heard: string, ignore = '') {
  const words = expected.split(/\s+/).filter(Boolean);
  const wanted = words.map(normalize);
  const said = heard.split(/\s+/).map(normalize).filter(Boolean);
  // Plus longue sous-suite commune : un mot en trop ou en moins ne décale pas le reste.
  const best = wanted.map(() => new Array<number>(said.length).fill(0));
  const at = (i: number, j: number) => best[i]?.[j] ?? 0;
  for (let i = wanted.length - 1; i >= 0; i--)
    for (let j = said.length - 1; j >= 0; j--)
      (best[i] as number[])[j] =
        wanted[i] === said[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
  const found = new Set<number>();
  for (let i = 0, j = 0; i < wanted.length && j < said.length;) {
    if (wanted[i] === said[j]) {
      found.add(i);
      i++;
      j++;
    } else if (at(i + 1, j) >= at(i, j + 1)) i++;
    else j++;
  }
  // Le prénom (« Awa. », « Awa's ») n'est pas jugé : la transcription l'écrit mal.
  const names = ignore.split(/\s+/).map(normalize).filter(Boolean);
  return words.map((word, i) => {
    const plain = wanted[i] as string;
    const skipped = !plain || names.includes(plain.replace(/'s$/, ''));
    return { word, recognized: skipped || found.has(i) };
  });
}
