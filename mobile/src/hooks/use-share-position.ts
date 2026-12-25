import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { type Point, sendVisitPosition } from "@/services/sathi-visits";
import { askVisitLocation, followPosition, type LocationProblem } from "@/services/visit-location";

/** Sends the Seva Sathi's latest position while `active` and while the app is in front. `ok` is null until the first try. */
export function useSharePosition(visitId: string, active: boolean, everyMs: number) {
  const [ok, setOk] = useState<boolean | null>(null);
  const [problem, setProblem] = useState<LocationProblem | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let latest: Point | null = null;
    let sending = false;
    let watch: { remove: () => void } | null = null;

    async function send() {
      if (!latest || sending || AppState.currentState !== "active") return;
      sending = true;
      try {
        await sendVisitPosition(visitId, latest);
        if (!stopped) setOk(true);
      } catch {
        if (!stopped) setOk(false);
      }
      sending = false;
    }

    void (async () => {
      const issue = await askVisitLocation();
      if (stopped) return;
      setProblem(issue);
      if (issue) return;
      const started = await followPosition((at) => {
        const first = !latest;
        latest = at;
        if (first) void send();
      });
      if (stopped) started.remove();
      else watch = started;
    })().catch(() => {
      if (!stopped) setProblem("signal");
    });
    const timer = setInterval(() => void send(), everyMs);

    return () => {
      stopped = true;
      clearInterval(timer);
      watch?.remove();
    };
  }, [active, attempt, everyMs, visitId]);

  return { ok, problem, retry: () => setAttempt((count) => count + 1) };
}
