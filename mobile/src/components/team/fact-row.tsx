import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";

/** One labelled value. Empty values are left out. */
export function FactRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (value == null || value === "") return null;
  return (
    <View className="mt-2">
      <AppText size="caption" tone="muted">
        {label}
      </AppText>
      <AppText size="small">{value}</AppText>
    </View>
  );
}

export function yesNo(yes: string, no: string, value: unknown) {
  if (value === true) return yes;
  if (value === false) return no;
  return null;
}

export function listText(value: unknown) {
  if (Array.isArray(value)) return value.filter((item) => item != null && item !== "").join(", ");
  if (value == null || value === "") return null;
  return String(value);
}
