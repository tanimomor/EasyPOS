import { useEffect, useRef, useState, type ReactNode } from 'react';
import { messageOf } from '@/shared/api/http';
import { Field } from '@/shared/ui/field';
import { ScanInput, SearchBox } from '@/shared/ui/scan-input';
import { toastError } from '@/shared/ui/toast';
import { nameOf, useGroups } from '../groups-store';
import { productsApi } from '../items-api';
import type { Item } from '../types';

interface ItemPickerProps {
  onSelect: (item: Item, how: 'scan' | 'search') => void;
  scanLabel?: string;
  scanNote?: string;
  searchLabel?: string;
  searchNote?: string;
  /** At the right end of the "Search Item" label, like "+ Add New". */
  searchAside?: ReactNode;
  /** A third column beside the two boxes, like "Stock". */
  extra?: ReactNode;
  scanPlaceholder?: string;
  searchPlaceholder?: string;
  /** The name of the chosen item, shown in the search box until the person types again. */
  chosen?: string;
  /** The person started typing over the chosen name. */
  onUnchoose?: () => void;
}

/**
 * The two ways to find an item that nearly every screen offers: scan its barcode
 * (a scanner types the code and presses Enter) or search part of its name or code. Both ask the server.
 */
export function ItemPicker({
  onSelect,
  scanLabel = 'Scan Barcode',
  scanNote,
  searchLabel = 'Search Item',
  searchNote,
  searchAside,
  extra,
  scanPlaceholder = 'Scan here',
  searchPlaceholder = 'Search here',
  chosen,
  onUnchoose,
}: ItemPickerProps) {
  const { categories } = useGroups();
  const [scan, setScan] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Item[]>([]);
  const [searching, setSearching] = useState(false);
  const [problem, setProblem] = useState('');
  const asked = useRef(0);
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<Item[]>([]);
  const typed = query.trim();

  // The box shows the items added last before anything is typed. Asked each time it opens, so a new item is there.
  useEffect(() => {
    if (!open || typed) return;
    let current = true;
    productsApi
      .list({ page: 1, limit: 5, flags: ['active'] })
      .then((p) => current && setRecent(p.items))
      .catch((err) => current && setProblem(messageOf(err)));
    return () => {
      current = false;
    };
  }, [open, typed]);

  // Typing waits a moment, then asks for the few best matches. An older answer never replaces a newer one.
  useEffect(() => {
    const q = query.trim();
    const id = ++asked.current;
    if (!q) {
      setResults([]);
      setSearching(false);
      setProblem('');
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      productsApi
        .list({ page: 1, limit: 8, search: q })
        .then((p) => {
          if (id !== asked.current) return;
          setResults(p.items);
          setProblem('');
        })
        .catch((err) => id === asked.current && setProblem(messageOf(err)))
        .finally(() => id === asked.current && setSearching(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const doScan = async (code: string) => {
    const wanted = code.trim();
    if (!wanted) return;
    try {
      const item = await productsApi.byCode(wanted);
      if (!item) return toastError(`No item has the code ${wanted}.`);
      setScan('');
      onSelect(item, 'scan');
    } catch (err) {
      toastError(messageOf(err));
    }
  };

  const shown = typed ? results : recent;
  const pick = (item: Item) => {
    setOpen(false);
    setQuery('');
    onSelect(item, 'search');
  };

  return (
    <div className={extra ? 'grid picker__grid3' : 'grid grid--2'}>
      <Field label={scanLabel} note={scanNote}>
        {(id) => <ScanInput id={id} label={scanLabel} value={scan} onChange={setScan} onSubmit={(c) => void doScan(c)} placeholder={scanPlaceholder} />}
      </Field>
      <Field label={searchLabel} note={searchNote} aside={searchAside}>
        {(id) => (
          <div
            className="picker"
            onFocus={() => setOpen(true)}
            onClick={(e) => e.target instanceof HTMLInputElement && setOpen(true)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
            onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          >
            <SearchBox
              id={id}
              label={searchLabel}
              value={chosen || query}
              onChange={(text) => {
                if (chosen) onUnchoose?.();
                setOpen(true);
                setQuery(text);
              }}
              placeholder={searchPlaceholder}
              onSearch={() => {
                if (results.length === 1) pick(results[0]!);
              }}
            />
            {open && (typed || recent.length > 0 || problem) && (
              // Keeping the press from moving the focus lets a click on a row arrive before the list closes.
              <ul className="picker__list" role="listbox" aria-label={typed ? 'Matching items' : 'Recently added items'} onMouseDown={(e) => e.preventDefault()}>
                {!typed && <li className="picker__note">Recently added</li>}
                {typed && searching && results.length === 0 && <li className="picker__note">Searching...</li>}
                {problem && (
                  <li className="picker__note" role="alert">
                    {problem}
                  </li>
                )}
                {typed && !searching && !problem && results.length === 0 && <li className="picker__note">No item matches</li>}
                {shown.map((i) => (
                  <li key={i.id} role="option" aria-selected={false}>
                    <button type="button" onClick={() => pick(i)}>
                      <b>{i.name}</b>
                      <span className="muted">
                        {i.code} · {nameOf(categories, i.categoryId)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Field>
      {extra}
    </div>
  );
}
