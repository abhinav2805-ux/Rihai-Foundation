import { useCallback, useEffect, useRef, useState } from "react";

const PAGE_SIZE = 20;

type PageResult<T> = T[] & { totalCount?: number };

function unique<T extends { id: string }>(rows: T[]) {
  const seen = new Set<string>();
  return rows.filter((row) => {
    if (seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });
}

function finished(rows: unknown[], nextPage: number) {
  const first = rows[0] as { totalCount?: number } | undefined;
  const total = first && "totalCount" in first ? Number(first.totalCount) : NaN;
  return rows.length < PAGE_SIZE || (!Number.isNaN(total) && nextPage * PAGE_SIZE >= total);
}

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
  const pageRef = useRef(1);
  const itemsRef = useRef<T[]>([]);
  itemsRef.current = items;

  const fetchPage = useCallback(
    async (nextPage: number, replace: boolean) => {
      const id = ++request.current;
      if (replace) setIsLoading(true);
      setError(null);
      try {
        const rows = await load(nextPage, PAGE_SIZE);
        if (id !== request.current) return;
        setItems((current) => unique(replace ? rows : [...current, ...rows]));
        setDone(finished(rows, nextPage));
        setPage(nextPage);
        pageRef.current = nextPage;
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

  const refreshQuiet = useCallback(async () => {
    const id = ++request.current;
    setError(null);
    try {
      const last = Math.max(1, pageRef.current);
      const collected: T[] = [];
      let nextPage = 1;
      for (; nextPage <= last; nextPage += 1) {
        const rows = await load(nextPage, PAGE_SIZE);
        if (id !== request.current) return;
        collected.push(...rows);
        if (rows.length < PAGE_SIZE) break;
      }
      const shown = Math.min(nextPage, last);
      setItems(unique(collected));
      setDone(finished(collected.slice(-PAGE_SIZE), shown) || collected.length === 0);
      setPage(shown);
      pageRef.current = shown;
    } catch (cause) {
      if (id !== request.current) return;
      if (itemsRef.current.length === 0) setError(cause);
    } finally {
      if (id === request.current) {
        setIsLoading(false);
        setRefreshing(false);
      }
    }
  }, [load]);

  useEffect(() => {
    setItems([]);
    setDone(false);
    pageRef.current = 1;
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
    refreshQuiet,
    loadMore: () => {
      if (isLoading || refreshing || done) return;
      return fetchPage(page + 1, false);
    },
  };
}
