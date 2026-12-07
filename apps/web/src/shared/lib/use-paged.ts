import type { Page } from '@easypos/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { messageOf } from '@/shared/api/http';

export interface Paged<T> {
  rows: T[];
  total: number;
  pages: number;
  page: number;
  size: number;
  search: string;
  loading: boolean;
  error: string;
  setPage: (n: number) => void;
  setSize: (n: number) => void;
  /** Typing waits a moment before it asks the server; `now` asks at once (a Search button). */
  setSearch: (text: string, now?: boolean) => void;
  reload: () => void;
}

interface Params {
  page: number;
  limit: number;
  search: string;
}

/**
 * A list that the server pages and searches. It asks again when the page, the size, the search or `deps` change,
 * and ignores an answer that arrives after a newer question.
 */
export function usePaged<T>(fetcher: (p: Params) => Promise<Page<T>>, deps: unknown[] = [], initialSize = 10, delayMs = 300): Paged<T> {
  const [page, setPage] = useState(1);
  const [size, setSizeState] = useState(initialSize);
  const [search, setSearchState] = useState('');
  const [asked, setAsked] = useState('');
  const [data, setData] = useState<Page<T> | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const latest = useRef(0);
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const depKey = JSON.stringify(deps);
  // A different filter starts again from page one.
  useEffect(() => setPage(1), [depKey, asked, size]);

  useEffect(() => {
    const id = ++latest.current;
    setLoading(true);
    fetchRef
      .current({ page, limit: size, search: asked })
      .then((p) => {
        if (id !== latest.current) return;
        setData(p);
        setError('');
      })
      .catch((err) => {
        if (id === latest.current) setError(messageOf(err));
      })
      .finally(() => {
        if (id === latest.current) setLoading(false);
      });
  }, [page, size, asked, depKey, tick]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const setSearch = useCallback(
    (text: string, now = false) => {
      setSearchState(text);
      clearTimeout(timer.current);
      if (now) setAsked(text.trim());
      else timer.current = setTimeout(() => setAsked(text.trim()), delayMs);
    },
    [delayMs],
  );

  return {
    rows: data?.items ?? [],
    total: data?.total ?? 0,
    pages: data?.pages ?? 1,
    page,
    size,
    search,
    loading,
    error,
    setPage,
    setSize: (n) => setSizeState(n),
    setSearch,
    reload: () => setTick((t) => t + 1),
  };
}
