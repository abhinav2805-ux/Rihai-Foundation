import { View } from "react-native";

import { LocationProblemNotice } from "@/components/location-problem";
import { Notice } from "@/components/ui/display";
import { useSharePosition } from "@/hooks/use-share-position";
import { useT } from "@/i18n";
import type { MyVisit } from "@/services/sathi-visits";

/** While this is on screen, the family sees the Seva Sathi moving. */
export function OnTheWay({ visit }: { visit: MyVisit }) {
  const t = useT();
  const { ok, problem, retry } = useSharePosition(visit.id, true, visit.positionEveryMs);
  return (
    <View className="gap-3">
      <Notice icon="smartphone" text={t.sathiVisit.keepOpen} boxed />
      {problem ? <LocationProblemNotice problem={problem} onRetry={retry} /> : null}
      {!problem && ok ? <Notice icon="navigation" text={t.sathiVisit.sharing} /> : null}
      {!problem && ok === false ? <Notice icon="alert-circle" text={t.sathiVisit.notSharing} /> : null}
    </View>
  );
}
