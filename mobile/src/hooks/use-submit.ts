import { useRef, useState } from "react";

/**
 * Runs one action at a time. A second tap while the first is still running is ignored,
 * even before the button has re-rendered as busy.
 */
export function useSubmit() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await action();
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return { run, busy };
}
