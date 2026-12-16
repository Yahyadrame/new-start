'use client';

import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  Dialog,
  DialogContent,
  DialogTitle,
} from '@newstart/ui';
import type { LucideIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import fr from '../../shared/i18n/fr.json';

const t = fr.adminShell.search;

type Entry = { href: string; label: string; Icon: LucideIcon };

/** La recherche rapide (Ctrl+K) : aller à une page ou lancer une action. */
export function QuickSearch({
  open,
  onOpenChange,
  entries,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: Entry[];
}) {
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-w-lg p-3 pt-14">
        <DialogTitle className="sr-only">{t.label}</DialogTitle>
        <Command label={t.label}>
          <CommandInput placeholder={t.placeholder} />
          <CommandList>
            <CommandEmpty className="p-3 text-sm text-text-muted">{t.empty}</CommandEmpty>
            {entries.map(({ href, label, Icon }) => (
              <CommandItem
                key={label}
                onSelect={() => {
                  onOpenChange(false);
                  router.push(href);
                }}
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
