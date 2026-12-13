import { BEARDS, BODY, CUTS, FRONT, HEAD, PARTS } from './parts';

export type AvatarTheme = 'light' | 'dark';
export type AvatarShape = 'rond' | 'carre';
export const AVATAR_VARIANTS = ['gris', 'theme', 'duo', 'anneau', 'noir', 'vert'] as const;
export type AvatarVariant = (typeof AVATAR_VARIANTS)[number];

export interface AvatarSpec {
  /** Palette : une clé de `PALETTES`. */
  palette: string;
  parts: string[];
  cut: string[];
}

/** [fond clair, silhouette] ; en sombre, le fond est assombri depuis la silhouette. */
export const PALETTES: Record<string, [string, string]> = {
  Quotidien: ['#DCEBFA', '#7FA6CC'],
  Pro: ['#E6E1F5', '#9A8BC9'],
  Business: ['#F5E6D0', '#C29A5F'],
  Voyage: ['#D6EFE9', '#5FA89A'],
  Amour: ['#F7DEE4', '#C97E8E'],
  Sport: ['#E3F0D2', '#86AD5C'],
  Actualité: ['#F3EACB', '#B49B4C'],
  Études: ['#E8E3DB', '#A08F78'],
  Corail: ['#F8DDD3', '#D2806A'],
  Indigo: ['#DDE0F7', '#7681C7'],
  Menthe: ['#D5F0DE', '#5BAA7C'],
  Ardoise: ['#DDE3E8', '#7C8C9A'],
  Prune: ['#EBD9EA', '#A56BA3'],
  Ocre: ['#F4E3C4', '#C79A3C'],
  Ciel: ['#D3EBF5', '#5FA3C4'],
  Lilas: ['#F6DCEF', '#C377B0'],
};
const paletteOf = (name: string): [string, string] => PALETTES[name] ?? ['#DDE3E8', '#7C8C9A'];
export const PALETTE_NAMES = Object.keys(PALETTES);

const GREY: Record<AvatarTheme, [string, string]> = {
  light: ['#E4E4E4', '#A6A6A6'],
  dark: ['#2A2A2A', '#6B6B6B'],
};

export function darken(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  return (
    '#' +
    [n >> 16, (n >> 8) & 255, n & 255]
      .map((v) =>
        Math.round(v * k)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

function colors(palette: string, variant: AvatarVariant, theme: AvatarTheme): [string, string] {
  if (variant === 'gris' || variant === 'anneau') return GREY[theme];
  if (variant === 'noir')
    return theme === 'light' ? ['#141414', '#5C5C5C'] : ['#1C1C1C', '#8A8A8A'];
  if (variant === 'vert') return ['#CCFF00', '#000000'];
  const [bg, fg] = paletteOf(palette);
  return theme === 'light' ? [bg, fg] : [darken(fg, 0.32), fg];
}

const pick = (names: string[], from: Record<string, string>) =>
  names.map((n) => from[n] ?? '').join('');

/** Partie des cheveux posée sur le front : elle passe devant la tête en « deux tons ». */
function front(spec: AvatarSpec): string {
  const own = pick(
    spec.parts.filter((p) => FRONT.has(p)),
    PARTS,
  );
  const fringe = spec.parts.some((p) => p === 'bob' || p === 'long')
    ? '<path d="M34 40c0-12 7-19 16-19s16 7 16 19c-4-6-9-8-16-8s-12 2-16 8z"/>'
    : '';
  return own + fringe;
}

/** SVG d'une silhouette. Un `<svg>` autonome : à afficher dans un `<img>`, pas dans le DOM. */
export function neutralSvg(
  spec: AvatarSpec,
  variant: AvatarVariant,
  theme: AvatarTheme,
  shape: AvatarShape,
): string {
  const [bg, fg] = colors(spec.palette, variant, theme);
  const ringCol = paletteOf(spec.palette)[1];
  const clip =
    shape === 'carre'
      ? '<rect width="100" height="100" rx="26"/>'
      : '<circle cx="50" cy="50" r="50"/>';
  const hairCol =
    variant === 'duo'
      ? darken(fg, theme === 'light' ? 0.62 : 0.6)
      : variant === 'noir'
        ? '#CCFF00'
        : fg;
  const hair = pick(spec.parts, PARTS);
  const behind = variant === 'duo' || variant === 'noir';
  const beardCol = variant === 'noir' ? (theme === 'light' ? '#3A3A3A' : '#5A5A5A') : hairCol;
  const beards = pick(
    spec.parts.filter((p) => BEARDS.has(p)),
    PARTS,
  );
  const inner = behind
    ? `<g fill="${hairCol}">${hair}</g><g fill="${fg}">${BODY + HEAD}</g><g fill="${hairCol}">${front(spec)}</g><g fill="${beardCol}">${beards}</g>`
    : `<g fill="${fg}">${hair + BODY + HEAD}</g>`;
  const ring =
    variant !== 'anneau'
      ? ''
      : shape === 'carre'
        ? `<rect x="2.5" y="2.5" width="95" height="95" rx="24" fill="none" stroke="${ringCol}" stroke-width="5"/>`
        : `<circle cx="50" cy="50" r="46.5" fill="none" stroke="${ringCol}" stroke-width="5"/>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><clipPath id="c">${clip}</clipPath></defs>` +
    `<g clip-path="url(#c)"><rect width="100" height="100" fill="${bg}"/>${inner}` +
    `<g stroke="${bg}" fill="${bg}">${pick(spec.cut, CUTS)}</g>${ring}</g></svg>`
  );
}

/** Les 12 contacts d'origine, tels que le porteur les a dessinés, puis ceux de NS-058 et NS-405 composés avec les pièces de la bibliothèque. */
export const CONTACT_AVATARS: Record<string, AvatarSpec> = {
  jade: { palette: 'Quotidien', parts: ['bun'], cut: [] },
  sam: { palette: 'Quotidien', parts: ['short'], cut: ['apron'] },
  leo: { palette: 'Quotidien', parts: ['quiff'], cut: ['collar'] },
  carter: { palette: 'Pro', parts: ['curly'], cut: ['glasses', 'pearls'] },
  emma: { palette: 'Pro', parts: ['ponytail'], cut: ['headset', 'collar'] },
  daniel: { palette: 'Business', parts: ['short'], cut: ['tie'] },
  grant: { palette: 'Voyage', parts: ['officerCap'], cut: ['collar'] },
  maya: { palette: 'Amour', parts: ['long'], cut: [] },
  kofi: { palette: 'Amour', parts: ['afroShort', 'beardLight'], cut: ['mouth'] },
  marcus: { palette: 'Sport', parts: ['buzz'], cut: ['jersey'] },
  nina: { palette: 'Actualité', parts: ['bob'], cut: ['mic'] },
  'prof-ade': { palette: 'Études', parts: ['grey', 'beard'], cut: ['glasses', 'mouth', 'collar'] },
  'dr-amara': { palette: 'Études', parts: ['bob'], cut: ['stethoscope'] },
  zoe: { palette: 'Indigo', parts: ['spaceBuns'], cut: ['glassesSquare', 'hoodie'] },
  theo: { palette: 'Prune', parts: ['pompadour'], cut: ['headset', 'scarf'] },
  finn: { palette: 'Ardoise', parts: ['beanie'], cut: ['headset', 'hoodie'] },
  'chef-ama': { palette: 'Corail', parts: ['braids'], cut: ['chef'] },
  lola: { palette: 'Lilas', parts: ['pixie'], cut: ['scarf', 'sunglasses'] },
  iris: { palette: 'Ocre', parts: ['sidePart'], cut: ['glassesSquare', 'turtleneck'] },
  'dr-ravi': { palette: 'Ciel', parts: ['short', 'mustache'], cut: ['glasses', 'collar', 'badge'] },
  hannah: { palette: 'Pro', parts: ['wavy'], cut: ['vneck'] },
  tess: { palette: 'Menthe', parts: ['cap'], cut: ['badge', 'scarf'] },
  milo: { palette: 'Quotidien', parts: ['balding', 'beard'], cut: ['glasses', 'vneck'] },
  rosa: { palette: 'Amour', parts: ['wavy'], cut: ['scarf'] },
  eli: { palette: 'Amour', parts: ['twa'], cut: ['hoodie'] },
  june: { palette: 'Amour', parts: ['locs'], cut: ['pearls'] },
  ben: { palette: 'Études', parts: ['short'], cut: ['hoodie'] },
  'ms-kim': { palette: 'Études', parts: ['bob'], cut: ['glasses', 'collar'] },
  'dr-lee': { palette: 'Études', parts: ['balding'], cut: ['glasses', 'bowtie'] },
  priya: { palette: 'Pro', parts: ['long'], cut: ['badge'] },
  'mr-ken': { palette: 'Pro', parts: ['buzz', 'goatee'], cut: ['tie'] },
  sofia: { palette: 'Business', parts: ['ponytail'], cut: ['pearls'] },
  luca: { palette: 'Voyage', parts: ['sidePart'], cut: ['bowtie'] },
  amy: { palette: 'Voyage', parts: ['cap'], cut: ['scarf'] },
  'guide-tom': { palette: 'Voyage', parts: ['cap', 'beardLight'], cut: ['badge'] },
  nadia: { palette: 'Voyage', parts: ['curly'], cut: ['headset'] },
  lily: { palette: 'Études', parts: ['bun'], cut: ['glasses', 'collar'] },
  max: { palette: 'Études', parts: ['quiff'], cut: ['glassesSquare', 'vneck'] },
  tina: { palette: 'Études', parts: ['ponytail'], cut: ['turtleneck'] },
  paul: { palette: 'Études', parts: ['grey'], cut: ['glasses', 'tie'] },
  anna: { palette: 'Études', parts: ['long'], cut: ['headset'] },
  ruby: { palette: 'Études', parts: ['pixie'], cut: ['glasses', 'scarf'] },
  james: { palette: 'Études', parts: ['sidePart', 'beardLight'], cut: ['tie'] },
  nora: { palette: 'Études', parts: ['bob'], cut: ['collar'] },
  omar: { palette: 'Études', parts: ['buzz', 'beard'], cut: ['vneck'] },
  grace: { palette: 'Études', parts: ['braids'], cut: ['pearls'] },
  jake: { palette: 'Sport', parts: ['short'], cut: ['jersey'] },
  bella: { palette: 'Sport', parts: ['bun'], cut: ['vneck'] },
  'coach-tony': { palette: 'Sport', parts: ['buzz', 'goatee'], cut: ['jersey'] },
  mia: { palette: 'Sport', parts: ['ponytail'], cut: ['badge'] },
  sara: { palette: 'Actualité', parts: ['wavy'], cut: ['mic'] },
  jack: { palette: 'Actualité', parts: ['quiff'], cut: ['mic', 'collar'] },
  kate: { palette: 'Actualité', parts: ['sidePart'], cut: ['headset'] },
  david: { palette: 'Actualité', parts: ['grey'], cut: ['glassesSquare', 'tie'] },
  'nurse-joy': { palette: 'Menthe', parts: ['twa'], cut: ['stethoscope'] },
  rita: { palette: 'Menthe', parts: ['bob'], cut: ['badge', 'collar'] },
  'dr-yuki': { palette: 'Menthe', parts: ['long'], cut: ['glasses', 'collar', 'badge'] },
  lina: { palette: 'Menthe', parts: ['braids'], cut: ['turtleneck'] },
  ryan: { palette: 'Indigo', parts: ['short'], cut: ['glasses', 'collar'] },
  lucy: { palette: 'Indigo', parts: ['ponytail'], cut: ['glassesSquare', 'turtleneck'] },
  eric: { palette: 'Indigo', parts: ['sidePart'], cut: ['glasses', 'tie'] },
  dina: { palette: 'Indigo', parts: ['bob'], cut: ['glassesSquare', 'collar'] },
  ella: { palette: 'Prune', parts: ['long'], cut: ['mic'] },
  nick: { palette: 'Prune', parts: ['wavy'], cut: ['glasses', 'scarf'] },
  julia: { palette: 'Prune', parts: ['bun'], cut: ['pearls'] },
  ray: { palette: 'Prune', parts: ['grey', 'beard'], cut: ['collar'] },
  kevin: { palette: 'Ardoise', parts: ['twa'], cut: ['hoodie'] },
  yuna: { palette: 'Ardoise', parts: ['spaceBuns'], cut: ['headset', 'jersey'] },
  dylan: { palette: 'Ardoise', parts: ['quiff', 'goatee'], cut: ['hoodie'] },
  ivy: { palette: 'Ardoise', parts: ['pixie'], cut: ['headset', 'turtleneck'] },
  hugo: { palette: 'Corail', parts: ['short', 'beard'], cut: ['chef'] },
  nancy: { palette: 'Corail', parts: ['ponytail'], cut: ['collar', 'badge'] },
  mei: { palette: 'Corail', parts: ['bun'], cut: ['turtleneck'] },
  chloe: { palette: 'Lilas', parts: ['wavy'], cut: ['glasses', 'scarf'] },
  marc: { palette: 'Lilas', parts: ['twa'], cut: ['hoodie'] },
  tara: { palette: 'Lilas', parts: ['long'], cut: ['pearls'] },
  felix: { palette: 'Ocre', parts: ['quiff'], cut: ['glasses', 'collar'] },
  clara: { palette: 'Ocre', parts: ['bob'], cut: ['scarf'] },
  noah: { palette: 'Ocre', parts: ['short', 'goatee'], cut: ['jersey'] },
  pablo: { palette: 'Corail', parts: ['sidePart', 'goatee'], cut: ['jersey'] },
  andre: { palette: 'Lilas', parts: ['grey'], cut: ['scarf'] },
  rose: { palette: 'Ocre', parts: ['bun'], cut: ['collar'] },
  owen: { palette: 'Ciel', parts: ['curly'], cut: ['glasses', 'hoodie'] },
  aisha: { palette: 'Ciel', parts: ['headscarf'], cut: ['glasses', 'collar'] },
  victor: { palette: 'Ciel', parts: ['grey', 'mustache'], cut: ['apron'] },
  elena: { palette: 'Ciel', parts: ['bun'], cut: ['turtleneck'] },
  samir: { palette: 'Pro', parts: ['short', 'beardLight'], cut: ['vneck'] },
  miriam: { palette: 'Pro', parts: ['long'], cut: ['scarf'] },
  joseph: { palette: 'Pro', parts: ['grey', 'beard'], cut: ['glasses', 'collar'] },
  anita: { palette: 'Pro', parts: ['bob'], cut: ['pearls'] },
  liam: { palette: 'Menthe', parts: ['cap', 'beardLight'], cut: ['apron'] },
  wanja: { palette: 'Menthe', parts: ['braids'], cut: ['scarf'] },
  diego: { palette: 'Menthe', parts: ['sidePart', 'goatee'], cut: ['jersey'] },
  freya: { palette: 'Menthe', parts: ['ponytail'], cut: ['hoodie'] },
  esther: { palette: 'Quotidien', parts: ['locs'], cut: ['turtleneck'] },
  oliver: { palette: 'Quotidien', parts: ['quiff'], cut: ['glassesSquare', 'vneck'] },
  salma: { palette: 'Quotidien', parts: ['headscarf'], cut: ['pearls'] },
  henry: { palette: 'Quotidien', parts: ['balding'], cut: ['glasses', 'tie'] },
  zack: { palette: 'Sport', parts: ['buzz', 'beardLight'], cut: ['hoodie'] },
  naomi: { palette: 'Sport', parts: ['ponytail'], cut: ['collar'] },
  'coach-bruno': { palette: 'Sport', parts: ['balding', 'goatee'], cut: ['jersey'] },
  arjun: { palette: 'Indigo', parts: ['curly'], cut: ['glasses', 'hoodie'] },
  chiara: { palette: 'Indigo', parts: ['bob'], cut: ['turtleneck'] },
  kwame: { palette: 'Indigo', parts: ['short', 'beard'], cut: ['apron'] },
  olivia: { palette: 'Prune', parts: ['bun'], cut: ['collar'] },
  jay: { palette: 'Prune', parts: ['cap', 'beardLight'], cut: ['headset', 'hoodie'] },
  hana: { palette: 'Prune', parts: ['spaceBuns'], cut: ['hoodie'] },
  tiago: { palette: 'Ardoise', parts: ['buzz'], cut: ['jersey'] },
  sana: { palette: 'Ardoise', parts: ['headscarf'], cut: ['headset'] },
  oscar: { palette: 'Ardoise', parts: ['balding', 'mustache'], cut: ['glasses', 'hoodie'] },
  zainab: { palette: 'Corail', parts: ['headscarf'], cut: ['chef'] },
  luis: { palette: 'Corail', parts: ['short', 'goatee'], cut: ['apron'] },
  meera: { palette: 'Corail', parts: ['long'], cut: ['apron'] },
  bianca: { palette: 'Ocre', parts: ['ponytail'], cut: ['hoodie'] },
  simon: { palette: 'Ocre', parts: ['short', 'mustache'], cut: ['turtleneck'] },
  'dr-imani': { palette: 'Ocre', parts: ['bun'], cut: ['glasses', 'badge'] },
  tariq: { palette: 'Ocre', parts: ['cap', 'beard'], cut: ['apron'] },
  ines: { palette: 'Ocre', parts: ['long'], cut: ['scarf'] },
  gabriel: { palette: 'Business', parts: ['sidePart'], cut: ['glasses', 'collar'] },
  thea: { palette: 'Business', parts: ['bob'], cut: ['tie'] },
  andy: { palette: 'Business', parts: ['buzz', 'beardLight'], cut: ['apron'] },
  celine: { palette: 'Business', parts: ['curly'], cut: ['hoodie'] },
  walter: { palette: 'Business', parts: ['grey', 'mustache'], cut: ['vneck'] },
  mario: { palette: 'Ardoise', parts: ['buzz', 'mustache'], cut: ['apron'] },
  paula: { palette: 'Ardoise', parts: ['ponytail'], cut: ['glasses', 'collar'] },
  femi: { palette: 'Ardoise', parts: ['cap', 'goatee'], cut: ['collar'] },
  greta: { palette: 'Ardoise', parts: ['braids'], cut: ['scarf'] },
  nils: { palette: 'Ardoise', parts: ['sidePart'], cut: ['glasses', 'turtleneck'] },
  joyce: { palette: 'Lilas', parts: ['bob'], cut: ['vneck'] },
  george: { palette: 'Lilas', parts: ['balding', 'beard'], cut: ['glasses', 'vneck'] },
  kim: { palette: 'Lilas', parts: ['spaceBuns'], cut: ['hoodie'] },
  ahmed: { palette: 'Lilas', parts: ['short', 'beardLight'], cut: ['hoodie'] },
  lucia: { palette: 'Lilas', parts: ['curly'], cut: ['pearls'] },
};
