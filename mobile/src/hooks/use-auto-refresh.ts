import { useEffect } from "react";
import { AppState } from "react-native";

/** Reloads every `everyMs` while the app is open, and at once when the user comes back to it. */
export function useAutoRefresh(reload: () => Promise<void>, everyMs: number, on = true) {
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void reload();
    }, everyMs);
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") void reload();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [reload, everyMs, on]);
}
