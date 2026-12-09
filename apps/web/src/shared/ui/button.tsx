import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cx } from '../lib/cx';

export type ButtonVariant = 'primary' | 'dark' | 'teal' | 'success' | 'outline' | 'brand-outline' | 'soft' | 'violet';

interface Look {
  variant?: ButtonVariant;
  small?: boolean;
  icon?: ReactNode;
  block?: boolean;
}

const classes = ({ variant = 'outline', small, block, iconOnly }: Look & { iconOnly?: boolean }) =>
  cx('btn', `btn--${variant}`, small && 'btn--sm', block && 'btn--block', iconOnly && 'btn--icon');

export function Button({ variant, small, icon, block, children, type = 'button', ...rest }: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={classes({ variant, small, block, iconOnly: !children })} {...rest}>
      {icon}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, small, icon, block, children, ...rest }: Look & LinkProps) {
  return (
    <Link className={classes({ variant, small, block, iconOnly: !children })} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
