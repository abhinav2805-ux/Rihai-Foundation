import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

type State<T> = {
  items: T[];
  isLoading: boolean;
  error: string | null;
};

/** Loads a list on mount and each time the screen is focused. Pass a stable function. */
export function useRemoteList<T>(load: () => Promise<T[]>) {
  const [state, setState] = useState<State<T>>({ items: [], isLoading: true, error: null });
  const pending = useRef<Promise<void> | null>(null);

  const reload = useCallback(() => {
    // Mount and focus usually fire together; share the one request.
    pending.current ??= load()
      .then((items) => setState({ items, isLoading: false, error: null }))
      .catch((error) => {
        const message = error instanceof Error ? error.message : "Something went wrong.";
        setState((current) => ({ ...current, isLoading: false, error: message }));
      })
      .finally(() => {
        pending.current = null;
      });
    return pending.current;
  }, [load]);

  // Focus alone is not reported for the first screen shown after sign-in.
  useEffect(() => {
    reload();
  }, [reload]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { ...state, reload };
}
