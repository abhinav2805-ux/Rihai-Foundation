import Slider from "@react-native-community/slider";
import { useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

/** The number moves with the finger. The list loads only after the finger is lifted. */
export function DistanceSlider({ value, min, max, onChosen }: { value: number; min: number; max: number; onChosen: (km: number) => void }) {
  const t = useT();
  const [moving, setMoving] = useState<number | null>(null);
  const shown = moving ?? value;
  return (
    <View className="mb-5 rounded-xl border border-line px-4 pb-2 pt-4">
      <AppText weight="semibold">{t.sathiVisit.within(shown)}</AppText>
      <Slider
        accessibilityLabel={t.sathiVisit.within(shown)}
        style={{ height: 44 }}
        minimumValue={min}
        maximumValue={max}
        step={1}
        value={value}
        minimumTrackTintColor={colors.ink}
        maximumTrackTintColor={colors.disabled}
        thumbTintColor={colors.ink}
        onValueChange={setMoving}
        onSlidingComplete={(km) => {
          setMoving(null);
          if (km !== value) onChosen(km);
        }}
      />
    </View>
  );
}
