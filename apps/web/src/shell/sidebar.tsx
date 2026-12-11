import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { cx } from '@/shared/lib/cx';
import { BrandMark } from '@/shared/ui/brand-mark';
import { useCalculator } from '@/shared/ui/calculator-store';
import { MENU, type MenuGroup } from './menu-data';

/** This one leaf has no screen of its own: it opens the floating calculator instead of navigating. */
const CALCULATOR_PATH = '/security/calculator';

function CalculatorLeaf({ label }: { label: string }) {
  const toggle = useCalculator((s) => s.toggle);
  return (
    <button type="button" className="nav__leaf" style={{ width: '100%', border: 0, background: 'none', font: 'inherit', textAlign: 'left', cursor: 'pointer' }} onClick={toggle}>
      {label}
    </button>
  );
}

function Group({ group, openByDefault }: { group: MenuGroup; openByDefault: boolean }) {
  const [open, setOpen] = useState(openByDefault);
  const Icon = group.icon;
  const only = group.blocks.length === 1 && group.blocks[0]!.length === 1 ? group.blocks[0]![0]! : null;

  // A group with one entry is a plain link; a bigger one opens.
  if (only && group.id !== 'dashboard') {
    return (
      <NavLink to={only.path} className={({ isActive }) => cx('nav__group', 'nav__group--link', isActive && 'nav__group--active')}>
        <Icon size={18} aria-hidden="true" />
        <span>{group.label}</span>
        <ChevronRight size={14} aria-hidden="true" className="nav__chevron" />
      </NavLink>
    );
  }
  return (
    <div>
      <button type="button" className={cx('nav__group', open && 'nav__group--active')} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon size={18} aria-hidden="true" />
        <span>{group.label}</span>
        {open ? <ChevronDown size={14} aria-hidden="true" className="nav__chevron" /> : <ChevronRight size={14} aria-hidden="true" className="nav__chevron" />}
      </button>
      {open && (
        <ul className="nav__list">
          {group.blocks.map((block, b) => (
            <li key={b} className="nav__block">
              <ul>
                {block.map((leaf) => (
                  <li key={leaf.path}>
                    {leaf.path === CALCULATOR_PATH ? (
                      <CalculatorLeaf label={leaf.label} />
                    ) : (
                      <NavLink to={leaf.path} end className={({ isActive }) => cx('nav__leaf', isActive && 'nav__leaf--active')}>
                        {leaf.label}
                      </NavLink>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Sidebar({ open }: { open: boolean }) {
  const { pathname } = useLocation();
  return (
    <nav className={cx('sidebar', open && 'sidebar--open')} aria-label="Main">
      <div className="brand">
        <BrandMark />
        <span className="brand__name">Mozaic ERP</span>
      </div>
      {MENU.map((section) => (
        <div key={section.heading} className="nav__section">
          <p className="nav__heading">{section.heading}</p>
          {section.groups.map((g) => (
            <Group key={g.id} group={g} openByDefault={g.blocks.flat().some((l) => l.path === pathname)} />
          ))}
        </div>
      ))}
    </nav>
  );
}
