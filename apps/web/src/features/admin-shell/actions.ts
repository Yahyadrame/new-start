import { FileUp, Megaphone, Sparkles } from 'lucide-react';
import fr from '../../shared/i18n/fr.json';

const t = fr.adminShell.actions;

/** Les raccourcis de la console : boutons du tableau de bord et recherche rapide. */
export const QUICK_ACTIONS = [
  { href: '/admin/announcements', label: t.newAnnouncement, Icon: Megaphone },
  { href: '/admin/statuses?tab=add', label: t.importStatuses, Icon: FileUp },
  { href: '/admin/statuses?tab=add', label: t.generate, Icon: Sparkles },
];
