import { Linking, Platform } from "react-native";

/** Opens the phone's own map app at a place. */
export function openInMaps(lat: number, lng: number) {
  const place = `${lat},${lng}`;
  const url = Platform.select({
    ios: `http://maps.apple.com/?q=${place}`,
    android: `geo:${place}?q=${place}`,
    default: `https://www.google.com/maps/search/?api=1&query=${place}`,
  });
  return Linking.openURL(url);
}
