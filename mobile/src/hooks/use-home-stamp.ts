import { useEffect, useRef } from "react";

/** Apply Home filters whenever the stamp changes, including the same row opened twice. */
export function useHomeStamp(stamp: string | undefined, apply: () => void) {
  const applyRef = useRef(apply);
  applyRef.current = apply;
  useEffect(() => {
    if (!stamp) return;
    applyRef.current();
  }, [stamp]);
}
