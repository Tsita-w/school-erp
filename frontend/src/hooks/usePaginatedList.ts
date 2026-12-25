import { useEffect, useState } from 'react';
import type { PageMeta, PaginatedResponse } from '../types';
import { getErrorMessage } from '../utils/getErrorMessage';

interface Result<T> {
  key: string;
  items: T[];
  meta: PageMeta | null;
  error: string;
}

export function usePaginatedList<T, P extends object>(
  fetcher: (params: P) => Promise<PaginatedResponse<T>>,
  params: P
) {
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);

  const paramsJson = JSON.stringify(params);
  const key = `${paramsJson}#${reloadKey}`;

  useEffect(() => {
    let cancelled = false; // ignore responses from outdated requests
    fetcher(JSON.parse(paramsJson) as P)
      .then((res) => {
        if (!cancelled) setResult({ key, items: res.data, meta: res.meta, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setResult({ key, items: [], meta: null, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [fetcher, paramsJson, key]);

  return {
    items: result?.items ?? [],
    meta: result?.meta ?? null,
    error: result?.error ?? '',
    loading: result?.key !== key,
    reload: () => setReloadKey((k) => k + 1),
  };
}