import { useState } from "react";
import { View } from "react-native";

import { ReasonBox } from "@/components/sathi/reason-box";
import { Button } from "@/components/ui/button";
import { ErrorText, Notice } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, type Messages, useT } from "@/i18n";
import { arriveAtVisit, type Point } from "@/services/sathi-visits";
import { currentVisitPin } from "@/services/visit-location";

function awayText(t: Messages, metres: number | null) {
  if (metres === null) return t.sathiVisit.noPlace;
  const distance = metres < 1000 ? t.sathiVisit.metres(metres) : t.sathiVisit.kilometres((metres / 1000).toFixed(1));
  return t.sathiVisit.tooFar(distance);
}

/** "Arrived" checks the phone's place. At the door with a wrong place, a short reason is enough. */
export function Arrive({ visitId, onArrived }: { visitId: string; onArrived: () => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [away, setAway] = useState<{ metres: number | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  function send(reason?: string) {
    run(async () => {
      setError(null);
      let at: Partial<Point> = {};
      try {
        const { lat, lng } = await currentVisitPin();
        at = { lat, lng };
      } catch {
        if (!reason) {
          setAway({ metres: null });
          return;
        }
      }
      try {
        const result = await arriveAtVisit(visitId, { ...at, reason });
        if (result.arrived) onArrived();
        else setAway({ metres: result.metres });
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View className="mt-4 gap-3">
      <Button label={t.sathiVisit.arrived} icon="check" loading={busy} onPress={() => send()} />
      <ErrorText message={error} />
      {away ? (
        <>
          <Notice icon="map-pin" text={awayText(t, away.metres)} boxed />
          <ReasonBox label={t.sathiVisit.whyHere} action={t.sathiVisit.atHouse} busy={busy} onSend={send} />
        </>
      ) : null}
    </View>
  );
}
