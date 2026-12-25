import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { errorText, useT } from "@/i18n";
import { listNearbyVisits, type NearbyResult, type Point } from "@/services/sathi-visits";
import { storage } from "@/services/storage";
import { askVisitLocation, currentVisitPin, followPosition, type LocationProblem } from "@/services/visit-location";
import { kmBetween } from "@/utils/distance";

const DISTANCE_KEY = "rihai.nearbyKm";
/** The list is read again after the phone has moved this far. */
const MOVED_KM = 0.3;

/** Pending visits around the Seva Sathi. The distance chosen last is remembered on this phone. */
export function useNearbyVisits() {
  const t = useT();
  const [data, setData] = useState<NearbyResult | null>(null);
  const [km, setKm] = useState<number | null>(null);
  const [located, setLocated] = useState(false);
  const [problem, setProblem] = useState<LocationProblem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const here = useRef<Point | null>(null);
  const request = useRef(0);

  const load = useCallback(
    async (from: Point, distance?: number, quiet = false) => {
      const id = ++request.current;
      if (!quiet) setIsLoading(true);
      if (!quiet) setError(null);
      try {
        const next = await listNearbyVisits(from, distance);
        // An older reply never replaces a newer one.
        if (id !== request.current) return;
        setData(next);
        setKm(distance ?? next.rules.defaultKm);
        setError(null);
      } catch (cause) {
        if (id === request.current && !quiet) setError(errorText(t, cause));
      }
      if (id === request.current) setIsLoading(false);
    },
    [t]
  );

  const locate = useCallback(async () => {
    setIsLoading(true);
    setProblem(null);
    try {
      const issue = await askVisitLocation();
      if (issue) {
        setProblem(issue);
        setIsLoading(false);
        return;
      }
      const { lat, lng } = await currentVisitPin();
      here.current = { lat, lng };
      setLocated(true);
    } catch {
      setProblem("signal");
      setIsLoading(false);
      return;
    }
    await load(here.current, (await storage.get<number>(DISTANCE_KEY)) ?? undefined);
  }, [load]);

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void locate();
  }, [locate]);

  const kmNow = useRef(km);
  kmNow.current = km;

  // While the list is open it follows the phone, so it always shows visits around where the Seva Sathi is now.
  useFocusEffect(
    useCallback(() => {
      if (!located) return;
      let watch: { remove: () => void } | null = null;
      let left = false;
      followPosition((at) => {
        if (left || !here.current || kmBetween(here.current, at) < MOVED_KM) return;
        here.current = at;
        void load(at, kmNow.current ?? undefined, true);
      })
        .then((started) => {
          if (left) started.remove();
          else watch = started;
        })
        .catch(() => undefined);
      return () => {
        left = true;
        watch?.remove();
      };
    }, [load, located])
  );

  function choose(distance: number) {
    setKm(distance);
    void storage.set(DISTANCE_KEY, distance);
    if (here.current) void load(here.current, distance);
  }

  function reload() {
    if (here.current) void load(here.current, km ?? undefined);
    else void locate();
  }

  return { data, km, problem, isLoading, error, here, choose, locate, reload };
}
