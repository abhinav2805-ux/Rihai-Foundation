import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef } from "react";

/** Calls `clear` when the screen loses focus, so PINs and codes do not stay on a screen left behind. */
export function useClearOnBlur(clear: () => void) {
  const latest = useRef(clear);
  useEffect(() => {
    latest.current = clear;
  });

  useFocusEffect(
    useCallback(() => {
      return () => latest.current();
    }, [])
  );
}
