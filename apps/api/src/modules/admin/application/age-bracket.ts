export type AgeBracket = '18-' | '19-25' | '26-35' | '36+' | 'unknown';

/** L'âge se montre par tranche seulement, jamais en année de naissance. */
export function ageBracket(birthYear: number | null, now: Date): AgeBracket {
  if (birthYear === null) return 'unknown';
  const age = now.getUTCFullYear() - birthYear;
  if (age <= 18) return '18-';
  if (age <= 25) return '19-25';
  return age <= 35 ? '26-35' : '36+';
}
