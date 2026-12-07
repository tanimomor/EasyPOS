import { useState, type ReactNode } from 'react';
import { Field } from '@/shared/ui/field';
import { ScanInput, SearchBox } from '@/shared/ui/scan-input';
import { toastError } from '@/shared/ui/toast';
import { nameOf, useItemsStore } from '../items-store';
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
}

/**
 * The two ways to find an item that nearly every screen offers: scan its barcode
 * (a scanner types the code and presses Enter) or search part of its name or code.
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
}: ItemPickerProps) {
  const { items, categories } = useItemsStore();
  const [scan, setScan] = useState('');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const results = q ? items.filter((i) => i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q)).slice(0, 8) : [];

  const doScan = (code: string) => {
    const wanted = code.trim().toLowerCase();
    if (!wanted) return;
    const item = items.find((i) => i.code.toLowerCase() === wanted);
    if (!item) return toastError(`No item has the code ${code.trim()}.`);
    setScan('');
    onSelect(item, 'scan');
  };

  const pick = (item: Item) => {
    setQuery('');
    onSelect(item, 'search');
  };

  return (
    <div className={extra ? 'grid picker__grid3' : 'grid grid--2'}>
      <Field label={scanLabel} note={scanNote}>
        {(id) => <ScanInput id={id} label={scanLabel} value={scan} onChange={setScan} onSubmit={doScan} placeholder={scanPlaceholder} />}
      </Field>
      <Field label={searchLabel} note={searchNote} aside={searchAside}>
        {(id) => (
          <div className="picker">
            <SearchBox
              id={id}
              label={searchLabel}
              value={query}
              onChange={setQuery}
              placeholder={searchPlaceholder}
              onSearch={() => {
                if (results.length === 1) pick(results[0]!);
              }}
            />
            {results.length > 0 && (
              <ul className="picker__list" role="listbox" aria-label="Matching items">
                {results.map((i) => (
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
