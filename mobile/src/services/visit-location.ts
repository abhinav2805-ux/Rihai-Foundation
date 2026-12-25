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

export async function currentVisitPin() {
  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    accuracy: position.coords.accuracy ?? undefined,
  };
}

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
