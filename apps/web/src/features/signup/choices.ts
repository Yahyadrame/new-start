import { SIGNUP_GOALS, SIGNUP_INTERESTS } from '@newstart/shared';
import {
  BookOpen,
  Briefcase,
  ChartColumn,
  ChefHat,
  Clapperboard,
  ClipboardCheck,
  Cpu,
  Dumbbell,
  Film,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  HeartPulse,
  Leaf,
  Music,
  Palette,
  Plane,
  Shirt,
  Sparkles,
  Store,
  Users,
  Volleyball,
  type LucideIcon,
} from 'lucide-react';
import type { Choice } from '../../shared/choice-chips';
import fr from '../../shared/i18n/fr.json';

const t = fr.signup;

const GOAL_ICONS: Record<(typeof SIGNUP_GOALS)[number], LucideIcon> = {
  SCHOLARSHIP: GraduationCap,
  WORK: Briefcase,
  TRAVEL: Plane,
  FRIENDS: Users,
  STUDIES: BookOpen,
  EXAMS: ClipboardCheck,
  BUSINESS: Store,
  CULTURE: Clapperboard,
};
const INTEREST_ICONS: Record<(typeof SIGNUP_INTERESTS)[number], LucideIcon> = {
  MUSIC: Music,
  FOOTBALL: Volleyball,
  SPORT: Dumbbell,
  MOVIES: Film,
  GAMING: Gamepad2,
  TECH: Cpu,
  BUSINESS: ChartColumn,
  HEALTH: HeartPulse,
  COOKING: ChefHat,
  TRAVEL: Plane,
  FASHION: Shirt,
  ART: Palette,
  SCIENCE: FlaskConical,
  FAITH: Sparkles,
  NATURE: Leaf,
  BOOKS: BookOpen,
};

export const GOAL_CHOICES: Choice[] = SIGNUP_GOALS.map((value) => ({
  value,
  label: t.goals[value].label,
  english: t.goals[value].english,
  icon: GOAL_ICONS[value],
}));
export const INTEREST_CHOICES: Choice[] = SIGNUP_INTERESTS.map((value) => ({
  value,
  label: t.interests[value],
  english: t.interestsEnglish[value],
  icon: INTEREST_ICONS[value],
}));
