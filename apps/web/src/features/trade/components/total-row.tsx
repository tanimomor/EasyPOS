import { useId, type ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';

/** One line of the totals panel: the label at the left, the box at the right. */
export function TotalRow({ label, children, divider }: { label: string; children: (id: string) => ReactNode; divider?: boolean }) {
  const id = useId();
  return (
    <div className={cx('trow', divider && 'trow--divider')}>
      <label htmlFor={id}>{label}</label>
      <div className="trow__control">{children(id)}</div>
    </div>
  );
}
