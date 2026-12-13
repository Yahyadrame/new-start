import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { z } from 'zod';

/** Âge minimum pour avoir un compte (conditions d'utilisation). */
export const MIN_AGE = 13;

/** Objectifs proposés à l'inscription, dans l'ordre d'affichage (écran 11). */
export const SIGNUP_GOALS = [
  'SCHOLARSHIP',
  'WORK',
  'TRAVEL',
  'FRIENDS',
  'STUDIES',
  'EXAMS',
  'BUSINESS',
  'CULTURE',
] as const;
export type SignupGoal = (typeof SIGNUP_GOALS)[number];

/** Centres d'intérêt à cocher à l'inscription : ils orienteront les contacts et les sujets proposés. */
export const SIGNUP_INTERESTS = [
  'MUSIC',
  'FOOTBALL',
  'SPORT',
  'MOVIES',
  'GAMING',
  'TECH',
  'BUSINESS',
  'HEALTH',
  'COOKING',
  'TRAVEL',
  'FASHION',
  'ART',
  'SCIENCE',
  'FAITH',
  'NATURE',
  'BOOKS',
] as const;
export type SignupInterest = (typeof SIGNUP_INTERESTS)[number];

/** Thème du catalogue qui répond à chaque centre d'intérêt (`data/catalogue.json`). */
export const INTEREST_TOPIC: Readonly<Record<SignupInterest, string>> = {
  MUSIC: 'culture',
  FOOTBALL: 'sport',
  SPORT: 'sport',
  MOVIES: 'culture',
  GAMING: 'gaming',
  TECH: 'tech',
  BUSINESS: 'work',
  HEALTH: 'health',
  COOKING: 'cooking',
  TRAVEL: 'travel',
  FASHION: 'fashion',
  ART: 'art',
  SCIENCE: 'science',
  FAITH: 'faith',
  NATURE: 'nature',
  BOOKS: 'books',
};

/** Thème qui répond à chaque objectif ; « se faire des amis » n'en a pas, les contacts du quotidien suffisent. */
export const GOAL_TOPIC: Readonly<Partial<Record<SignupGoal, string>>> = {
  SCHOLARSHIP: 'studies',
  WORK: 'work',
  TRAVEL: 'travel',
  STUDIES: 'studies',
  EXAMS: 'studies',
  BUSINESS: 'work',
  CULTURE: 'culture',
};

/** Thèmes à mettre en avant pour une personne : son objectif d'abord, puis ses centres d'intérêt, sans doublon. */
export function recommendedTopics(
  goal: SignupGoal,
  interests: readonly SignupInterest[],
): string[] {
  const slugs = [GOAL_TOPIC[goal], ...interests.map((i) => INTEREST_TOPIC[i])];
  return [...new Set(slugs.filter((s): s is string => s !== undefined))];
}

/** Numéro validé et ramené au format E.164 ; sans indicatif, on suppose le Sénégal (+221). */
export const PhoneE164 = z.string().transform((value, ctx) => {
  const phone = parsePhoneNumberFromString(value, 'SN');
  if (!phone?.isValid()) {
    ctx.addIssue({ code: 'custom', message: "Ce numéro n'est pas valide." });
    return z.NEVER;
  }
  return phone.number;
});

/** Profil envoyé avec la demande de code ; le compte n'est créé qu'à la vérification. */
export const SignupProfile = z.strictObject({
  firstName: z.string().trim().min(2).max(30),
  phone: PhoneE164,
  /** Objectif principal : le premier de `goals` quand la personne en coche plusieurs. */
  goal: z.enum(SIGNUP_GOALS),
  goals: z.array(z.enum(SIGNUP_GOALS)).max(SIGNUP_GOALS.length).default([]),
  interests: z.array(z.enum(SIGNUP_INTERESTS)).max(SIGNUP_INTERESTS.length).default([]),
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()),
  acceptTerms: z.literal(true),
  smsOptIn: z.boolean().default(false),
  voiceConsent: z.boolean().default(false),
});
export type SignupProfile = z.infer<typeof SignupProfile>;
