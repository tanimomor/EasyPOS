import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

export type StatTone = 'orange' | 'blue' | 'green' | 'violet' | 'navy' | 'red';

/** A number card: a coloured icon tile, a small caps label, the figure and a line under it. */
export function StatCard({ label, value, note, icon: Icon, tone = 'blue' }: { label: string; value: ReactNode; note?: ReactNode; icon: LucideIcon; tone?: StatTone }) {
  return (
    <div className="card stat">
      <span className={cx('stat__icon', `stat__icon--${tone}`)} aria-hidden="true">
        <Icon size={18} />
      </span>
      <div>
        <p className="stat__label">{label}</p>
        <p className="stat__value">{value}</p>
        {note && <p className="stat__note">{note}</p>}
      </div>
    </div>
  );
}

/** The row of stat cards at the top of a screen. */
export const StatRow = ({ children }: { children: ReactNode }) => <div className="stat-row">{children}</div>;
