import { useEffect, useRef, useState } from "react";

import type { MapPin } from "@/components/visit-map";
import { areaFromPin, askVisitLocation, currentVisitPin, startPinForDistrict, type LocationProblem } from "@/services/visit-location";

const CENTRE_OF_INDIA: MapPin = { lat: 22.9734, lng: 78.6569 };

type Options = {
  /** The place chosen earlier, when the user comes back to change it. */
  initial: (MapPin & { accuracy?: number }) | null;
  district: { state: string; district: string };
  onAddress: (found: { area: string; pinCode: string }) => void;
};

/** The pin of the house: starts near the user, follows the map, and looks up the area one request at a time. */
export function useVisitPlace({ initial, district, onAddress }: Options) {
  const [pin, setPin] = useState<MapPin>(initial ?? CENTRE_OF_INDIA);
  const [accuracy, setAccuracy] = useState(initial?.accuracy);
  // True only after the user's own location was read or they moved the map. The starting point is never a home.
  const [placed, setPlaced] = useState(!!initial);
  const [ready, setReady] = useState(!!initial);
  const [locating, setLocating] = useState(false);
  const [problem, setProblem] = useState<LocationProblem | null>(null);
  const started = useRef(!!initial);
  const lookingUp = useRef(false);
  const nextLookup = useRef<MapPin | null>(null);

  async function lookUp(place: MapPin) {
    nextLookup.current = place;
    if (lookingUp.current) return;
    lookingUp.current = true;
    while (nextLookup.current) {
      const current: MapPin = nextLookup.current;
      nextLookup.current = null;
      try {
        onAddress(await areaFromPin(current.lat, current.lng));
      } catch {
        // The user can type the area and PIN code.
      }
    }
    lookingUp.current = false;
  }

  async function useMine() {
    setLocating(true);
    try {
      const issue = await askVisitLocation();
      setProblem(issue);
      if (!issue) {
        const here = await currentVisitPin();
        setPin({ lat: here.lat, lng: here.lng });
        setAccuracy(here.accuracy);
        setPlaced(true);
        void lookUp(here);
      }
    } catch {
      setProblem("signal");
    }
    setLocating(false);
  }

  function move(next: MapPin) {
    setPin(next);
    setAccuracy(undefined);
    setPlaced(true);
    void lookUp(next);
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      setPin(await startPinForDistrict(district.state, district.district));
      setReady(true);
      await useMine();
    })();
  });

  return { pin, accuracy, placed, ready, locating, problem, move, useMine };
}
