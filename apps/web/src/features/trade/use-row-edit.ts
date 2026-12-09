import { useEffect, useRef } from 'react';
import { productsApi, type Item } from '@/features/items';
import { messageOf } from '@/shared/api/http';
import { toastError } from '@/shared/ui/toast';
import type { Line } from './types';
import type { Entry } from './use-entry';

/**
 * Choosing a row of the list brings it back into the form above, to be changed. `load` fills the form from the row;
 * `clear` empties it when the row is let go.
 */
export function useRowEdit(entry: Pick<Entry, 'lines' | 'selected' | 'setSelected'>, load: (line: Line, item: Item) => void, clear: () => void) {
  const editing = entry.lines.find((l) => l.key === entry.selected);
  const key = editing?.key;
  const inForm = useRef('');

  useEffect(() => {
    if (!editing) {
      if (inForm.current) clear();
      inForm.current = '';
      return;
    }
    let current = true;
    inForm.current = editing.key;
    // Emptied first, so the row before cannot be saved over this one while the item is on its way.
    clear();
    productsApi
      .get(editing.itemId)
      .then((item) => current && load(editing, item))
      .catch((err) => current && toastError(messageOf(err)));
    return () => {
      current = false;
    };
    // Only another row starts again: `load` and `clear` are new on every draw.
  }, [key]);

  /** Another item is being chosen: let the row go and leave the form to the new item. */
  const stop = () => {
    inForm.current = '';
    if (editing) entry.setSelected('');
  };

  return { editing, stop };
}
