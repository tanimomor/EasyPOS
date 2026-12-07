import { useEffect, useState } from 'react';
import { messageOf } from '@/shared/api/http';
import { toastError } from '@/shared/ui/toast';
import { tradeApi } from './trade-api';
import type { Doc, DocKind } from './types';

/** The newest documents of one kind, for a drop-down or a short list. It asks again when `version` changes. */
export function useDocs(kind: DocKind, status?: string, version = 0): Doc[] {
  const [docs, setDocs] = useState<Doc[]>([]);
  useEffect(() => {
    let current = true;
    tradeApi
      .list(kind, { page: 1, limit: 100, status })
      .then((p) => current && setDocs(p.items))
      .catch((err) => current && toastError(messageOf(err)));
    return () => {
      current = false;
    };
  }, [kind, status, version]);
  return docs;
}
