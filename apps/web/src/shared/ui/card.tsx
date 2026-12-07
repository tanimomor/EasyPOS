import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

interface CardProps {
  title?: ReactNode;
  actions?: ReactNode;
  accent?: boolean;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

export function Card({ title, actions, accent, className, bodyClassName, children }: CardProps) {
  return (
    <section className={cx('card', accent && 'card--accent', className)}>
      {(title || actions) && (
        <header className="card__head">
          <h2 style={{ fontSize: 'var(--text-strong)', fontWeight: 700 }}>{title}</h2>
          {actions}
        </header>
      )}
      <div className={cx('card__body', bodyClassName)}>{children}</div>
    </section>
  );
}
