import { BookOpen } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '../lib/cx';
import { Button } from './button';
import { notInDesign } from './toast';

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  /** Orange title, as on the entry and list screens of Purchase and Sales. */
  brandTitle?: boolean;
  breadcrumb?: Array<{ label: string; to?: string }>;
  actions?: ReactNode;
  /** The two buttons many screens have at the top right. */
  guide?: boolean;
}

/** "গাইড পড়ুন" and "Start Tutorial": in the designs, but what they open is not. */
export function GuideButtons() {
  return (
    <>
      <Button variant="soft" small icon={<BookOpen size={15} aria-hidden="true" />} onClick={() => notInDesign('Guide')}>
        গাইড পড়ুন
      </Button>
      <Button variant="violet" small onClick={() => notInDesign('Tutorial')}>
        Start Tutorial
      </Button>
    </>
  );
}

export function PageHeader({ title, description, brandTitle, breadcrumb, actions, guide }: PageHeaderProps) {
  return (
    <>
      {breadcrumb && (
        <nav className="breadcrumb" aria-label="Breadcrumb">
          {breadcrumb.map((b, i) => (
            <span key={b.label}>
              {i > 0 && ' / '}
              {b.to ? <Link to={b.to}>{b.label}</Link> : b.label}
            </span>
          ))}
        </nav>
      )}
      <header className="page-head">
        <div>
          <h1 className={cx('page-head__title', brandTitle && 'page-head__title--brand')}>{title}</h1>
          {description && <p className="page-head__sub">{description}</p>}
        </div>
        <div className="page-head__actions">
          {actions}
          {guide && <GuideButtons />}
        </div>
      </header>
    </>
  );
}
