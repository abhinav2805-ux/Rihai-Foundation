"use dom";

import type { DOMProps } from "expo/dom";
import { useEffect, useRef } from "react";

import { MAP } from "@/constants/map";

export type MapPlace = { lat: number; lng: number };
export type MapMark = MapPlace & { id: string; color: string };
/** `move` goes up each time the app moves the map, so the same place can be shown again. */
export type MapView = MapPlace & { zoom: number; move: number };

/** The few parts of the Google Maps JavaScript API used here. */
type GMap = {
  addListener: (event: string, run: () => void) => void;
  getCenter: () => { lat: () => number; lng: () => number } | undefined;
  setCenter: (place: MapPlace) => void;
  setZoom: (zoom: number) => void;
};
type GMarker = { setPosition: (place: MapPlace) => void; setMap: (map: GMap | null) => void };
type GMaps = {
  importLibrary: (name: string) => Promise<unknown>;
  Map: new (at: HTMLElement, options: object) => GMap;
  Marker: new (options: object) => GMarker;
};
type MapWindow = Window & { google?: { maps: GMaps }; onGoogleMaps?: () => void; gm_authFailure?: () => void };

/** A round dot, drawn by us, so no picture has to be fetched. */
const DOT = "M 0,0 m -8,0 a 8,8 0 1,0 16,0 a 8,8 0 1,0 -16,0";

/** Runs in a web view, not in the app itself. */
export default function GoogleMapPage({
  apiKey,
  language,
  view,
  marks,
  onReady,
  onFailed,
  onMoved,
}: {
  apiKey: string;
  language: string;
  view: MapView;
  marks: MapMark[];
  onReady: () => Promise<void>;
  onFailed: () => Promise<void>;
  onMoved: (centre: MapPlace) => Promise<void>;
  dom?: DOMProps;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<GMap | null>(null);
  const pins = useRef<Record<string, GMarker>>({});
  const latest = useRef({ view, marks, onReady, onFailed, onMoved });

  function drawMarks() {
    const maps = (window as MapWindow).google?.maps;
    if (!map.current || !maps) return;
    const wanted = new Set(latest.current.marks.map((mark) => mark.id));
    for (const mark of latest.current.marks) {
      const position = { lat: mark.lat, lng: mark.lng };
      const pin = pins.current[mark.id];
      if (pin) pin.setPosition(position);
      else
        pins.current[mark.id] = new maps.Marker({
          map: map.current,
          position,
          clickable: false,
          icon: { path: DOT, fillColor: mark.color, fillOpacity: 1, strokeColor: "#FFFFFF", strokeWeight: 3 },
        });
    }
    for (const id of Object.keys(pins.current)) {
      if (wanted.has(id)) continue;
      pins.current[id].setMap(null);
      delete pins.current[id];
    }
  }

  // Google's script is fetched once. A retry opens a new page.
  useEffect(() => {
    const page = window as MapWindow;
    let over = false;
    const fail = () => {
      if (over) return;
      over = true;
      void latest.current.onFailed();
    };
    const timer = setTimeout(fail, MAP.failAfterMs);
    // Google calls this when the key is refused.
    page.gm_authFailure = fail;
    page.onGoogleMaps = () => {
      void (async () => {
        try {
          const maps = page.google!.maps;
          await Promise.all([maps.importLibrary("maps"), maps.importLibrary("marker")]);
          if (over || !box.current) return;
          const { lat, lng, zoom } = latest.current.view;
          const made = new maps.Map(box.current, {
            center: { lat, lng },
            zoom,
            minZoom: MAP.minZoom,
            maxZoom: MAP.maxZoom,
            disableDefaultUI: true,
            clickableIcons: false,
            keyboardShortcuts: false,
            gestureHandling: "greedy",
          });
          map.current = made;
          let ready = false;
          made.addListener("idle", () => {
            if (!ready) {
              ready = true;
              clearTimeout(timer);
              drawMarks();
              if (!over) void latest.current.onReady();
            }
            const centre = made.getCenter();
            if (centre && !over) void latest.current.onMoved({ lat: centre.lat(), lng: centre.lng() });
          });
        } catch {
          fail();
        }
      })();
    };
    const script = document.createElement("script");
    const query = new URLSearchParams({ key: apiKey, v: "weekly", loading: "async", callback: "onGoogleMaps", language, region: "IN" });
    script.src = `https://maps.googleapis.com/maps/api/js?${query}`;
    script.async = true;
    script.onerror = fail;
    document.head.appendChild(script);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each page
  }, []);

  useEffect(() => {
    latest.current = { ...latest.current, onReady, onFailed, onMoved };
  });

  useEffect(() => {
    latest.current.marks = marks;
    drawMarks();
  }, [marks]);

  useEffect(() => {
    const next = { lat: view.lat, lng: view.lng, zoom: view.zoom, move: view.move };
    latest.current.view = next;
    map.current?.setZoom(next.zoom);
    map.current?.setCenter({ lat: next.lat, lng: next.lng });
  }, [view.lat, view.lng, view.zoom, view.move]);

  // Google changes the position of its own box, so the size comes from the one around it.
  return (
    <div style={{ position: "fixed", inset: 0, background: "#F2F2F2" }}>
      <div ref={box} style={{ width: "100%", height: "100%" }} />
    </div>
  );
}
