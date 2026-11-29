/**
 * « Jeux » et « Série » sont réunis dans « Jouer » (NS-308) : les anciennes adresses, gardées dans des
 * favoris ou une appli installée, y mènent encore. Redirections temporaires, que le navigateur ne retient pas.
 * @returns {{ source: string; destination: string; permanent: boolean }[]}
 */
export function redirects() {
  return [
    { source: '/games', destination: '/play', permanent: false },
    { source: '/series', destination: '/play?tab=series', permanent: false },
  ];
}
