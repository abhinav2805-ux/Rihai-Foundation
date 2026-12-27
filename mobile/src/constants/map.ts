/**
 * The map: OpenStreetMap data drawn by MapLibre, with tiles from OpenFreeMap. No key, no account and no limit.
 * The library is fetched at a fixed version and refused if its fingerprint differs. The second address is a spare.
 */
const LIBRARY = "maplibre-gl@5.24.2/dist/maplibre-gl";

export const MAP = {
  hosts: [`https://cdn.jsdelivr.net/npm/${LIBRARY}`, `https://unpkg.com/${LIBRARY}`],
  scriptHash: "sha384-X6kbdejl82fAIaiA17OIV7LfhWyT6rQvwuUjE6h1+vcrMM+DMjVkzy6lgHDrNksF",
  styleHash: "sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK",
  tiles: "https://tiles.openfreemap.org/styles/bright",
  /** Tells the tile server which app is asking. The page itself is not opened. */
  origin: "https://rihaifoundation.com",
  /** Towns and streets only. Country borders are never drawn. */
  minZoom: 8,
  maxZoom: 19,
  houseZoom: 16.5,
  areaZoom: 10.5,
  failAfterMs: 20_000,
} as const;
