import { Folder, LayoutGrid, Pin, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '@/shared/lib/cx';
import { ALL_ENTRIES, ALL_MENUS, findEntry, type MenuEntry } from '@/shell/all-menus';
import { GreetingBanner } from '../components/greeting-banner';
import { usePrefs } from '../prefs-store';

const TONES = ['violet', 'pink', 'cyan', 'green', 'orange', 'blue'] as const;
const toneOf = (e: MenuEntry) => TONES[ALL_ENTRIES.indexOf(e) % TONES.length]!;

function PinButton({ entry, pinned }: { entry: MenuEntry; pinned: boolean }) {
  const toggle = usePrefs((s) => s.togglePin);
  return (
    <button type="button" className={cx('pinbtn', pinned && 'pinbtn--on')} aria-pressed={pinned} aria-label={`${pinned ? 'Unpin' : 'Pin'} ${entry.label}`} onClick={() => toggle(entry.path)}>
      <Pin size={14} aria-hidden="true" fill={pinned ? 'currentColor' : 'none'} />
    </button>
  );
}

/** Menu Dashboard: your pinned favourites, and every menu of the software in one place. */
export function MenuDashboardPage() {
  const favorites = usePrefs((s) => s.favorites);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const match = (e: MenuEntry) => !q || e.label.toLowerCase().includes(q) || e.group.toLowerCase().includes(q);
  const pinned = favorites.map((p) => findEntry(p)).filter((e): e is MenuEntry => !!e && match(e));
  const categories = ALL_MENUS.map((c) => ({ ...c, shown: c.entries.filter(match) })).filter((c) => c.shown.length > 0);

  return (
    <>
      <header className="page-head">
        <h1 className="page-head__title mdash__title">
          <LayoutGrid size={22} aria-hidden="true" /> Menu Dashboard
        </h1>
        <div className="input-icon mdash__search">
          <input className="input" type="search" placeholder="Search menu..." aria-label="Search menu" value={query} onChange={(e) => setQuery(e.target.value)} />
          <Search size={16} aria-hidden="true" />
        </div>
      </header>
      <div className="stack">
        <GreetingBanner />

        <section className="mdash__fav" aria-label="Pinned Favorites">
          <h2>
            <Pin size={18} aria-hidden="true" /> Pinned Favorites
          </h2>
          {pinned.length === 0 ? (
            <p className="mdash__none">{q ? 'No pinned menu matches your search.' : 'Nothing is pinned yet. Use the pin beside a menu below.'}</p>
          ) : (
            <ul className="mdash__tiles">
              {pinned.map((e) => (
                <li key={e.path} className="mdash__tile">
                  <Link to={e.path} className="mdash__tilelink">
                    <span className={cx('mdash__icon', `mdash__icon--${toneOf(e)}`)} aria-hidden="true">
                      <e.icon size={20} />
                    </span>
                    <span className="mdash__tiletext">
                      <b>{e.tileLabel ?? e.label}</b>
                      <small>{e.group}</small>
                    </span>
                  </Link>
                  <PinButton entry={e} pinned />
                </li>
              ))}
            </ul>
          )}
        </section>

        <h2 className="mdash__all">
          <LayoutGrid size={16} aria-hidden="true" /> All Menus
        </h2>
        {categories.length === 0 && <p className="muted">No menu matches “{query}”.</p>}
        <div className="mdash__grid">
          {categories.map((c) => (
            <section key={c.name} className="card mdash__cat" aria-label={c.name}>
              <header>
                <h3>
                  <Folder size={16} aria-hidden="true" /> {c.name}
                </h3>
                <span className="muted">({c.entries.length})</span>
              </header>
              <ul>
                {c.shown.map((e) => (
                  <li key={e.path}>
                    <Link to={e.path}>
                      <e.icon size={15} aria-hidden="true" />
                      <span>{e.label}</span>
                    </Link>
                    <PinButton entry={e} pinned={favorites.includes(e.path)} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
