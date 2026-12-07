import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';

export type Tone = 'brand' | 'pink' | 'red' | 'lavender' | 'mint' | 'cream' | 'blue';

/** A dashboard card: a soft icon tile and the title at the left, and what the person can change at the right. */
export function SectionCard({ icon: Icon, tone = 'brand', title, actions, className, children }: { icon: LucideIcon; tone?: Tone; title: string; actions?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cx('card dsec', className)} aria-label={title}>
      <header className="dsec__head">
        <h2>
          <span className={cx('dsec__tile', `dsec__tile--${tone}`)} aria-hidden="true">
            <Icon size={18} />
          </span>
          {title}
        </h2>
        <div className="dsec__actions">{actions}</div>
      </header>
      <div className="dsec__body">{children}</div>
    </section>
  );
}
