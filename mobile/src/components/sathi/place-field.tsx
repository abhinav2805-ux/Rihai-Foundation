import { useState } from "react";
import { View } from "react-native";

import { LocationProblemNotice } from "@/components/location-problem";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { Notice } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { useT } from "@/i18n";
import { askVisitLocation, currentVisitPin, type LocationProblem, namesOfPlace } from "@/services/visit-location";
import type { SathiPlace } from "@/types";

/** The phone's own place instead of a typed address. Read only when the button is pressed. */
export function PlaceField({ place, onChange }: { place: SathiPlace | null; onChange: (place: SathiPlace) => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [problem, setProblem] = useState<LocationProblem | null>(null);

  function take() {
    run(async () => {
      setProblem(null);
      try {
        const issue = await askVisitLocation();
        if (issue) {
          setProblem(issue);
          return;
        }
        const { lat, lng } = await currentVisitPin();
        onChange({ lat, lng, ...(await namesOfPlace(lat, lng)) });
      } catch {
        setProblem("signal");
      }
    });
  }

  return (
    <View className="mb-5">
      <AppText size="small" weight="medium">
        {t.sathi.placeTitle} *
      </AppText>
      <AppText size="caption" tone="muted" className="mb-3 mt-1">
        {t.sathi.placeWhy}
      </AppText>
      {problem ? <LocationProblemNotice problem={problem} onRetry={take} /> : null}
      {!problem && place ? (
        <>
          <Notice icon="check-circle" text={t.sathi.placeFound} boxed />
          <TextButton label={t.sathi.placeAgain} icon="refresh-cw" onPress={take} className="self-start" />
        </>
      ) : null}
      {!problem && !place ? (
        <Button label={t.sathi.placeTake} icon="crosshair" variant="inverse" className="border border-ink" loading={busy} onPress={take} />
      ) : null}
    </View>
  );
}
