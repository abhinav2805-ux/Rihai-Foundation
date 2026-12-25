import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ErrorText, ListRow } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import type { VisitDraft } from "@/context/visit-ask";
import { useT } from "@/i18n";
import { SLOT_HOURS, visitDayLabel, visitSlotLabel } from "@/utils/visit-time";

export function VisitConfirmForm({
  visit,
  busy,
  error,
  onConfirm,
}: {
  visit: VisitDraft & { slotStart: string };
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
}) {
  const t = useT();
  const { language } = useSession();
  const address = [visit.house, visit.area, visit.landmark, visit.pinCode].filter(Boolean).join(", ");
  return (
    <Screen
      header={<BackHeader />}
      footer={
        <>
          <ErrorText message={error} />
          <Button label={t.family.visitConfirm} onPress={onConfirm} loading={busy} />
        </>
      }
    >
      <AppText size="title" className="mb-4">
        {t.family.visitSummary}
      </AppText>
      <View className="rounded-xl border border-line">
        <ListRow icon="map-pin" caption={t.family.visitAddress} title={address} />
        <View className="border-t border-line">
          <ListRow
            icon="clock"
            caption={t.family.visitTime}
            title={visitDayLabel(visit.slotStart, language)}
            subtitle={visitSlotLabel(visit.slotStart, SLOT_HOURS, language)}
          />
        </View>
      </View>
    </Screen>
  );
}
