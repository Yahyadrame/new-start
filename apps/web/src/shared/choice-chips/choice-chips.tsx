'use client';

import { Check, type LucideIcon } from 'lucide-react';
import fr from '../i18n/fr.json';
import styles from './choice-chips.module.css';

export type Choice = {
  value: string;
  label: string;
  hint?: string;
  /** Pour les tuiles : icône et mot anglais. */
  icon?: LucideIcon;
  english?: string;
};

/**
 * Puces à cocher façon réseaux sociaux : plusieurs choix, jusqu'à `max`.
 * Chaque puce est un vrai bouton (`aria-pressed`) d'au moins 44 px ; une fois le maximum atteint,
 * les autres se grisent mais restent lisibles.
 */
export function ChoiceChips({
  legend,
  choices,
  value,
  max,
  onChange,
  layout = 'cards',
  onPick,
}: {
  legend: string;
  choices: Choice[];
  value: string[];
  max: number;
  onChange: (next: string[]) => void;
  layout?: 'cards' | 'pills' | 'tiles';
  /** Appelé quand un choix est ajouté (pas quand il est retiré). */
  onPick?: (choice: Choice) => void;
}) {
  const full = value.length >= max;
  const toggle = (v: string) =>
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="sr-only">{legend}</legend>
      <ul className={layout !== 'pills' ? 'grid grid-cols-2 gap-2.5' : 'flex flex-wrap gap-2.5'}>
        {choices.map((choice) => {
          const { value: v, label, hint, icon: Icon, english } = choice;
          const on = value.includes(v);
          return (
            <li key={v} className={layout !== 'pills' ? 'flex' : undefined}>
              <button
                type="button"
                aria-pressed={on}
                disabled={full && !on}
                onClick={() => {
                  toggle(v);
                  if (!on) onPick?.(choice);
                }}
                className={
                  layout === 'tiles'
                    ? `${styles.tile} ${on ? styles.on : 'border-line bg-surface-1'}`
                    : `flex min-h-11 w-full gap-2 border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text disabled:opacity-50 ${
                        layout === 'cards'
                          ? 'min-h-24 flex-col rounded-2xl p-4'
                          : 'items-center rounded-full px-4 py-2'
                      } ${on ? 'border-accent bg-surface-2' : 'border-line bg-surface-1'}`
                }
              >
                {Icon && <Icon aria-hidden="true" className="size-7" />}
                <span className="flex items-center gap-2 text-[15px] font-semibold">
                  {on && (
                    <Check
                      aria-hidden="true"
                      className={`size-4 shrink-0 ${layout === 'tiles' ? '' : 'text-accent-text'}`}
                    />
                  )}
                  {label}
                </span>
                {english && (
                  <span lang="en" className="text-[13px] opacity-70">
                    {english}
                  </span>
                )}
                {hint && <span className="text-[13px] text-text-muted">{hint}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p role="status" className="text-[13px] text-text-muted">
        {fr.signup.chosen.replace('{n}', String(value.length)).replace('{max}', String(max))}
      </p>
    </fieldset>
  );
}
