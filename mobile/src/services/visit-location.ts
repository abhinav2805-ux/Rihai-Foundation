import * as Location from "expo-location";

export type LocationProblem = "denied" | "gps" | "signal";

export async function askVisitLocation(): Promise<LocationProblem | null> {
  const services = await Location.hasServicesEnabledAsync();
  if (!services) return "gps";
  const current = await Location.getForegroundPermissionsAsync();
  const status = current.granted ? current : await Location.requestForegroundPermissionsAsync();
  if (!status.granted) return "denied";
  return null;
}

const LOCATION_WAIT_MS = 15_000;

/** Throws when no position arrives in time, for example indoors with a weak signal. */
export async function currentVisitPin() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error("No position in time")), LOCATION_WAIT_MS);
  });
  const position = await Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
    tooLong,
  ]).finally(() => clearTimeout(timer));
  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    accuracy: position.coords.accuracy ?? undefined,
  };
}

/** Where the map opens before the user has chosen a place. Never sent as the home. */
export async function startPinForDistrict(state: string, district: string) {
  try {
    const found = await Location.geocodeAsync(`${district}, ${state}, India`);
    if (found[0]) return { lat: found[0].latitude, lng: found[0].longitude };
  } catch {
    // The user can still place the pin by hand.
  }
  return { lat: 22.9734, lng: 78.6569 };
}

export async function areaFromPin(lat: number, lng: number) {
  const rows = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
  const first = rows[0];
  if (!first) return { area: "", pinCode: "" };
  const area = [first.street, first.district, first.city, first.subregion].filter(Boolean).join(", ");
  return { area, pinCode: first.postalCode?.replace(/\D/g, "").slice(0, 6) ?? "" };
}

/** Follows the phone while the caller's screen is open. Never in the background. */
export function followPosition(onMove: (at: { lat: number; lng: number }) => void) {
  return Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 0 }, (position) =>
    onMove({ lat: position.coords.latitude, lng: position.coords.longitude })
  );
}

/** The server's limit for a place name. */
const NAME_LIMIT = 60;

/** What the phone calls the state and district of a place. Empty when it cannot say, for example in a browser. */
export async function namesOfPlace(lat: number, lng: number) {
  try {
    const first = (await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }))[0];
    const names = [first?.subregion, first?.city, first?.district].filter((name): name is string => !!name);
    return { state: (first?.region ?? "").slice(0, NAME_LIMIT), districtNames: [...new Set(names.map((name) => name.slice(0, NAME_LIMIT)))] };
  } catch {
    return { state: "", districtNames: [] };
  }
}
