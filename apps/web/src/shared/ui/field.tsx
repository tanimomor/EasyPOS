import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { cx } from '../lib/cx';

interface FieldProps {
  label: ReactNode;
  required?: boolean;
  /** Small grey text after the label, like "(prints on its own line)". */
  note?: ReactNode;
  hint?: ReactNode;
  /** Something at the right end of the label row, like a lock icon. */
  aside?: ReactNode;
  brandLabel?: boolean;
  className?: string;
  children: (id: string) => ReactNode;
}

/** A label, the control it labels, and an optional hint. The control gets the id to attach. */
export function Field({ label, required, note, hint, aside, brandLabel, className, children }: FieldProps) {
  const id = useId();
  return (
    <div className={cx('field', className)}>
      <div className={cx('field__label', brandLabel && 'field__label--brand')}>
        <label htmlFor={id}>
          {label}
          {required && <span className="field__req"> *</span>}
          {note && <span className="field__note"> {note}</span>}
        </label>
        {aside}
      </div>
      {children(id)}
      {hint && <p className="field__hint">{hint}</p>}
    </div>
  );
}

export const TextInput = ({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) => <input className={cx('input', className)} {...rest} />;

export const NumberInput = ({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) => (
  <input type="number" inputMode="decimal" className={cx('input', className)} {...rest} />
);

export interface Option {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: Option[];
  placeholder?: string;
  /** Ends the list with "+ Create new"; choosing it calls this and leaves the value as it was. */
  onCreate?: () => void;
}

const CREATE_NEW = '__create_new__';

export function Select({ options, placeholder, className, onCreate, onChange, ...rest }: SelectProps) {
  return (
    <select
      className={cx('select', className)}
      onChange={(e) => (onCreate && e.target.value === CREATE_NEW ? onCreate() : onChange?.(e))}
      {...rest}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
      {onCreate && <option value={CREATE_NEW}>+ Create new</option>}
    </select>
  );
}

export function Check({ label, className, ...rest }: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cx('check', className)}>
      <input type="checkbox" {...rest} />
      {label}
    </label>
  );
}

export function CheckChip({ label, ...rest }: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="check-chip">
      <input type="checkbox" {...rest} />
      {label}
    </label>
  );
}

/** An on/off switch with a label, for settings like "Edit Card Number". */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)}>
      <span className="switch__knob" />
    </button>
  );
}
