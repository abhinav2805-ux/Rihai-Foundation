import { useCallback, useEffect, useRef, useState } from "react";

const PAGE_SIZE = 20;

type PageResult<T> = T[] & { totalCount?: number };

/** First page, next page at the end, pull to refresh. An older reply never replaces a newer one. */
export function usePagedList<T extends { id: string }>(
  load: (page: number, limit: number) => Promise<PageResult<T>>,
  resetKey: string
) {
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(1);
  const [done, setDone] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const request = useRef(0);

  const fetchPage = useCallback(
    async (nextPage: number, replace: boolean) => {
      const id = ++request.current;
      if (replace) setIsLoading(true);
      setError(null);
      try {
        const rows = await load(nextPage, PAGE_SIZE);
        if (id !== request.current) return;
        setItems((current) => {
          const merged = replace ? rows : [...current, ...rows];
          const seen = new Set<string>();
          return merged.filter((row) => {
            if (seen.has(row.id)) return false;
            seen.add(row.id);
            return true;
          });
        });
        const total = rows[0] && "totalCount" in rows[0] ? Number((rows[0] as { totalCount?: number }).totalCount) : NaN;
        setDone(rows.length < PAGE_SIZE || (!Number.isNaN(total) && nextPage * PAGE_SIZE >= total));
        setPage(nextPage);
      } catch (cause) {
        if (id !== request.current) return;
        setError(cause);
      } finally {
        if (id === request.current) {
          setIsLoading(false);
          setRefreshing(false);
        }
      }
    },
    [load]
  );

  useEffect(() => {
    setItems([]);
    setDone(false);
    fetchPage(1, true);
  }, [fetchPage, resetKey]);

  return {
    items,
    isLoading,
    refreshing,
    error,
    reload: () => {
      setRefreshing(true);
      return fetchPage(1, true);
    },
    loadMore: () => {
      if (isLoading || refreshing || done) return;
      return fetchPage(page + 1, false);
    },
  };
}
