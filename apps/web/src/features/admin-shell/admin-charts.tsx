import { CEFR_LEVELS, type AdminStatsDay } from '@newstart/shared';
import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import fr from '../../shared/i18n/fr.json';

const t = fr.adminShell.home;
const card = 'min-w-0 rounded-2xl border border-line bg-surface-1 p-4';
const axis = { fill: 'var(--color-text-muted)', fontSize: 11 };

const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

/** Des effectifs vers des pourcentages du total, dans l'ordre donné. */
export function toShares(entries: [string, number][]): [string, number][] {
  const total = entries.reduce((sum, [, count]) => sum + count, 0) || 1;
  return entries.map(([label, count]) => [label, Math.round((count / total) * 100)]);
}

/** C2 n'apparaît que si quelqu'un l'a. */
export const levelRows = (levels: Record<string, number>) =>
  toShares(
    CEFR_LEVELS.filter((level) => level !== 'C2' || levels[level]).map((level) => [
      level,
      levels[level] ?? 0,
    ]),
  );

/** Des barres horizontales en pourcentages. */
export function Bars({ label, rows }: { label: string; rows: [string, number][] }) {
  // Comme sur la maquette, la plus grande valeur remplit la ligne.
  const max = Math.max(1, ...rows.map(([, share]) => share));
  return (
    <ul aria-label={label} className="space-y-3">
      {rows.map(([name, share]) => (
        <li key={name} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-2.5">
          <span className="first-letter:uppercase">{name}</span>
          <span aria-hidden="true">
            <span
              className="block h-2.5 rounded-r bg-viz"
              style={{ width: `${(share / max) * 100}%` }}
            />
          </span>
          <span className="text-right font-semibold">{share} %</span>
        </li>
      ))}
    </ul>
  );
}

/** La courbe des personnes actives et la répartition des inscrits par niveau. */
export function AdminCharts({
  days,
  levels,
}: {
  days: AdminStatsDay[];
  levels: Record<string, number>;
}) {
  const points = days.map(({ day, active }) => ({ day: dayLabel(day), active }));
  const shares = levelRows(levels);
  return (
    <div className="grid gap-3.5 xl:grid-cols-3">
      <section className={`${card} xl:col-span-2`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display font-semibold">{t.activePeople}</h2>
          <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs">{t.fortnight}</span>
        </div>
        <AreaChart
          responsive
          data={points}
          title={t.activePeople}
          className="h-52 w-full"
          margin={{ top: 4, right: 8 }}
        >
          <CartesianGrid vertical={false} stroke="var(--color-line)" />
          <XAxis dataKey="day" interval={1} tick={axis} tickLine={false} axisLine={false} />
          <YAxis width={32} allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{
              background: 'var(--color-bg)',
              border: '1px solid var(--color-line)',
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Area
            dataKey="active"
            name={t.actives}
            stroke="var(--color-viz)"
            strokeWidth={2}
            fill="var(--color-viz)"
            fillOpacity={0.12}
            dot={{ r: 3, fill: 'var(--color-viz)' }}
          />
        </AreaChart>
        <details className="mt-2">
          <summary className="cursor-pointer py-3.5 text-xs text-text-muted">{t.asTable}</summary>
          <table className="w-full text-left text-sm">
            <thead className="text-text-muted">
              <tr>
                <th className="py-1 font-medium">{t.day}</th>
                <th className="py-1 font-medium">{t.actives}</th>
              </tr>
            </thead>
            <tbody>
              {points.map(({ day, active }) => (
                <tr key={day} className="border-t border-line">
                  <td className="py-1">{day}</td>
                  <td className="py-1">{active}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>
      <section className={card}>
        <h2 className="mb-3 font-display font-semibold">{t.levels}</h2>
        <Bars label={t.levels} rows={shares} />
      </section>
    </div>
  );
}
