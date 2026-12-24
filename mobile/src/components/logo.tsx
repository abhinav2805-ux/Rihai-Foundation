import { Image } from "react-native";

export function Logo({ size }: { size: number }) {
  return (
    <Image
      accessibilityLabel="Rihai Foundation"
      source={require("@/assets/images/rihai-logo.png")}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  );
}
