import { ChartPie, ClipboardList, Pin, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '@/shared/lib/cx';
import { toast } from '@/shared/ui/toast';
import { CARDS, type ReportCard } from '../cards';
import { useReportPins } from '../pins-store';
import { REPORTS } from '../report-defs';

function Card({ card, pinned, onPin, section }: { card: ReportCard; pinned: boolean; onPin: () => void; section: 'pinned' | 'all' }) {
  const ready = card.id in REPORTS;
  const body = (
    <>
      <span className="rp__icon" aria-hidden="true">
        <card.icon size={22} />
      </span>
      <span className="rp__words">
        <b>{card.title}</b>
        <span>{card.text}</span>
        {!ready && <small>Later</small>}
      </span>
    </>
  );
  return (
    <li className={cx('rp__card', !ready && 'rp__card--later', section === 'pinned' && 'rp__card--pinned')}>
      {ready ? (
        <Link to={`/reports/${card.id}`}>{body}</Link>
      ) : (
        <button type="button" onClick={() => toast(`${card.title} will come after its entry screens are built.`)}>
          {body}
        </button>
      )}
      <button type="button" className="rp__pin" aria-pressed={pinned} aria-label={`${pinned ? 'Unpin' : 'Pin'} ${card.title}`} onClick={onPin}>
        <Pin size={14} />
      </button>
    </li>
  );
}

export function ReportsDashboardPage() {
  const { pins, toggle } = useReportPins();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = CARDS.filter((c) => !q || `${c.title} ${c.text}`.toLowerCase().includes(q));
  const pinned = CARDS.filter((c) => pins.includes(c.id));

  return (
    <div className="stack rp">
      <header className="rp__banner">
        <h1>
          <ChartPie size={24} aria-hidden="true" /> Reports Dashboard
        </h1>
        <p>Access all your inventory, sales, accounts &amp; HR reports from one place.</p>
      </header>

      <section className="rp__banner" aria-label="Pinned Favorites">
        <h2>
          <Pin size={16} aria-hidden="true" /> Pinned Favorites
        </h2>
        {pinned.length === 0 ? (
          <p>Press the pin on a report to keep it here.</p>
        ) : (
          <ul className="rp__grid">
            {pinned.map((c) => (
              <Card key={c.id} card={c} section="pinned" pinned onPin={() => toggle(c.id)} />
            ))}
          </ul>
        )}
      </section>

      <div className="rp__bar">
        <h2>
          <ClipboardList size={16} aria-hidden="true" /> All Reports
        </h2>
        <div className="input-icon rp__search">
          <input className="input" aria-label="Search reports" placeholder="Search reports..." value={query} onChange={(e) => setQuery(e.target.value)} />
          <Search size={16} aria-hidden="true" />
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="muted">No report matches.</p>
      ) : (
        <ul className="rp__grid" aria-label="All Reports">
          {shown.map((c) => (
            <Card key={c.id} card={c} section="all" pinned={pins.includes(c.id)} onPin={() => toggle(c.id)} />
          ))}
        </ul>
      )}
    </div>
  );
}
