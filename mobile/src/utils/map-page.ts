import { MAP } from "@/constants/map";

export type MapPlace = { lat: number; lng: number };
export type MapMark = MapPlace & { id: string; color: string };
export type MapView = { centre: MapPlace; zoom: number; marks: MapMark[] };

/** What the page tells the app. `moved` comes only when the user moved the map, never for the app's own moves. */
export type MapMessage = { type: "ready" } | { type: "failed" } | ({ type: "moved" } & MapPlace);

/** Numbers and colours only go into the page, as JSON, so nothing typed by a person can run there. */
const json = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** Runs inside the page. */
const SCRIPT = `
(function () {
  var CONFIG = __CONFIG__;
  var view = CONFIG.view, map = null, pins = {}, byUser = false, loaded = false, over = false;

  function tell(message) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  function fail() {
    if (loaded || over) return;
    over = true;
    tell({ type: "failed" });
  }

  function drawMarks() {
    var wanted = {};
    view.marks.forEach(function (mark) {
      wanted[mark.id] = true;
      if (pins[mark.id]) pins[mark.id].setLngLat([mark.lng, mark.lat]);
      else pins[mark.id] = new maplibregl.Marker({ color: mark.color }).setLngLat([mark.lng, mark.lat]).addTo(map);
    });
    Object.keys(pins).forEach(function (id) {
      if (wanted[id]) return;
      pins[id].remove();
      delete pins[id];
    });
  }

  window.setMarks = function (marks) {
    view.marks = marks;
    if (map) drawMarks();
  };
  window.showPlace = function (centre, zoom) {
    view.centre = centre;
    view.zoom = zoom;
    if (!map) return;
    byUser = false;
    map.easeTo({ center: [centre.lng, centre.lat], zoom: zoom, duration: 250 });
  };

  function start() {
    try {
      map = new maplibregl.Map({
        container: "map",
        style: CONFIG.tiles,
        center: [view.centre.lng, view.centre.lat],
        zoom: view.zoom,
        minZoom: CONFIG.minZoom,
        maxZoom: CONFIG.maxZoom,
        attributionControl: { compact: false },
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false
      });
    } catch (error) {
      return fail();
    }
    map.touchZoomRotate.disableRotation();
    if (CONFIG.pick) {
      // Zooming keeps the pin on the same spot.
      map.touchZoomRotate.enable({ around: "center" });
      map.scrollZoom.enable({ around: "center" });
    }
    map.on("style.load", function () {
      map.getStyle().layers.forEach(function (layer) {
        if (layer["source-layer"] === "boundary") map.removeLayer(layer.id);
      });
    });
    map.on("load", function () {
      loaded = true;
      drawMarks();
      if (!over) tell({ type: "ready" });
    });
    map.on("movestart", function (event) {
      if (event.originalEvent) byUser = true;
    });
    map.on("moveend", function () {
      if (!byUser || map.isMoving()) return;
      byUser = false;
      var centre = map.getCenter();
      view.centre = { lat: centre.lat, lng: centre.lng };
      if (CONFIG.pick) tell({ type: "moved", lat: centre.lat, lng: centre.lng });
    });
  }

  function load(at) {
    if (at >= CONFIG.hosts.length) return fail();
    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = CONFIG.hosts[at] + ".css";
    css.integrity = CONFIG.styleHash;
    css.crossOrigin = "anonymous";
    document.head.appendChild(css);
    var script = document.createElement("script");
    script.src = CONFIG.hosts[at] + ".js";
    script.integrity = CONFIG.scriptHash;
    script.crossOrigin = "anonymous";
    script.onload = start;
    script.onerror = function () { load(at + 1); };
    document.head.appendChild(script);
  }

  setTimeout(fail, CONFIG.failAfterMs);
  load(0);
})();
`;

/** `pick`: the user moves the map under a fixed pin, and each new centre is reported. */
export function mapPage(view: MapView, pick: boolean) {
  const { hosts, scriptHash, styleHash, tiles, minZoom, maxZoom, failAfterMs } = MAP;
  const config = json({ view, pick, hosts, scriptHash, styleHash, tiles, minZoom, maxZoom, failAfterMs });
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body,#map{margin:0;height:100%;background:#f2f2f2}.maplibregl-ctrl-attrib{font-size:10px}</style>
</head><body><div id="map"></div><script>${SCRIPT.replace("__CONFIG__", () => config)}</script></body></html>`;
}

export const showPlaceScript = (centre: MapPlace, zoom: number) => `window.showPlace && showPlace(${json(centre)}, ${json(zoom)}); true;`;
export const setMarksScript = (marks: MapMark[]) => `window.setMarks && setMarks(${json(marks)}); true;`;

export function readMapMessage(data: string): MapMessage | null {
  try {
    const message = JSON.parse(data) as Partial<Record<string, unknown>>;
    if (message.type === "ready" || message.type === "failed") return { type: message.type };
    if (message.type === "moved" && typeof message.lat === "number" && typeof message.lng === "number")
      return { type: "moved", lat: message.lat, lng: message.lng };
  } catch {
    // Not one of ours.
  }
  return null;
}
