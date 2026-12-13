import {
  BookOpen,
  Briefcase,
  Car,
  ChefHat,
  Cpu,
  Dumbbell,
  Drama,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  HandHeart,
  Heart,
  HeartPulse,
  House,
  Languages,
  Leaf,
  MessageCircle,
  Newspaper,
  Palette,
  PawPrint,
  PiggyBank,
  Plane,
  Shirt,
  type LucideIcon,
} from 'lucide-react';

export const TOPIC_ICONS: Record<string, LucideIcon> = {
  love: Heart,
  studies: GraduationCap,
  news: Newspaper,
  sport: Dumbbell,
  work: Briefcase,
  travel: Plane,
  health: HeartPulse,
  tech: Cpu,
  culture: Drama,
  gaming: Gamepad2,
  cooking: ChefHat,
  fashion: Shirt,
  art: Palette,
  science: FlaskConical,
  faith: HandHeart,
  nature: Leaf,
  books: BookOpen,
  english: Languages,
  pets: PawPrint,
  money: PiggyBank,
  cars: Car,
  family: House,
};

/** Icône du thème d'un contact. Décorative : le rôle ou le thème est toujours écrit à côté. */
export function TopicIcon({
  topic,
  className,
}: {
  topic?: string | null | undefined;
  className?: string;
}) {
  const Icon = (topic && TOPIC_ICONS[topic]) || MessageCircle;
  return <Icon aria-hidden="true" className={className ?? 'size-4 shrink-0'} />;
}
