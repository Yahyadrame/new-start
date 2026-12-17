'use client';

import type { AdminTodo } from '@newstart/shared';
import { Button, Popover, PopoverContent, PopoverTrigger } from '@newstart/ui';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import fr from '../../shared/i18n/fr.json';
import { getAdmin } from './stats-api';

const t = fr.adminShell.bell;
const o = fr.adminShell.overview;

/** La cloche : ce qui attend l'équipe (statuts à relire, annonces programmées). */
export function AdminBell() {
  const [todo, setTodo] = useState<AdminTodo | 'error' | null>(null);
  useEffect(() => {
    getAdmin<AdminTodo>('todo').then(setTodo, () => setTodo('error'));
  }, []);

  const rows =
    todo && todo !== 'error'
      ? [
          { n: todo.draftStatuses, text: o.drafts, href: '/admin/statuses' },
          { n: todo.plannedAnnouncements, text: o.planned, href: '/admin/announcements' },
        ].filter((row) => row.n > 0)
      : [];
  const total = rows.reduce((sum, row) => sum + row.n, 0);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative rounded-xl bg-surface-1"
          aria-label={total ? t.labelCount.replace('{n}', String(total)) : t.label}
        >
          <Bell aria-hidden="true" />
          {total > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-danger px-1 text-xs font-semibold text-white"
            >
              {total}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        {todo === 'error' && <p role="alert">{t.error}</p>}
        {todo !== 'error' && rows.length === 0 && <p>{t.nothing}</p>}
        <ul className="grid gap-1">
          {rows.map(({ n, text, href }) => (
            <li key={href}>
              <Link href={href} className="block rounded-lg px-2 py-2 hover:bg-surface-2">
                {text.replace('{n}', String(n))}
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
