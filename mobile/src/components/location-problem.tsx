import { Linking, Platform, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/display";
import { useT } from "@/i18n";
import type { LocationProblem } from "@/services/visit-location";

/** Says why the Seva Sathi's location is missing and what to do about it. */
export function LocationProblemNotice({ problem, onRetry }: { problem: LocationProblem; onRetry: () => void }) {
  const t = useT();
  const text = { denied: t.sathiVisit.denied, gps: t.sathiVisit.gpsOff, signal: t.sathiVisit.noSignal }[problem];
  return (
    <View className="gap-3">
      <Notice icon="map-pin" text={text} boxed />
      {problem === "denied" && Platform.OS !== "web" ? (
        <Button label={t.sathiVisit.openSettings} icon="settings" onPress={() => void Linking.openSettings()} />
      ) : null}
      <Button label={t.common.tryAgain} icon="refresh-cw" variant="inverse" className="border border-ink" onPress={onRetry} />
    </View>
  );
}
