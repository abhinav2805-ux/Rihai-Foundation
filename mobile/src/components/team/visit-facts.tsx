import { router } from "expo-router";
import { View } from "react-native";

import { FactRow } from "@/components/team/fact-row";
import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { Notice } from "@/components/ui/display";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import type { TeamVisitDetail } from "@/types/team-visit";
import { visitDayLabel, visitHours, visitSlotLabel } from "@/utils/visit-time";

export function VisitFacts({ visit }: { visit: TeamVisitDetail }) {
  const t = useT();
  const { language } = useSession();
  const when = visit.slotStart
    ? `${visitDayLabel(visit.slotStart, language)}, ${visitSlotLabel(visit.slotStart, visitHours(visit), language)}`
    : null;
  const names = t.teamVisit.statusNames as Record<string, string>;
  return (
    <View>
      <AppText size="title" accessibilityRole="header">
        {t.teamVisit.title}
      </AppText>
      <AppText size="small" tone="muted" className="mt-1">
        {visit.caseId ?? t.teamVisit.noMatter}
      </AppText>
      {visit.caseRef ? (
        <View className="items-start">
          <TextButton
            label={t.teamVisit.openMatter}
            icon="folder"
            onPress={() => router.push({ pathname: "/team/case/[id]", params: { id: visit.caseRef! } })}
          />
        </View>
      ) : null}
      {visit.missed ? <Notice icon="clock" text={t.teamVisit.missedNote} boxed /> : null}
      <FactRow label={t.teamVisit.status} value={names[visit.status] ?? visit.status} />
      <FactRow label={t.teamVisit.time} value={when} />
      <FactRow label={t.teamVisit.address} value={visit.address} />
      <FactRow label={t.teamVisit.family} value={`${visit.familyName} · ${visit.familyPhone}`} />
      <FactRow label={t.teamVisit.sathi} value={visit.sathiName ? `${visit.sathiName} · ${visit.sathiPhone}` : null} />
      <FactRow
        label={t.teamVisit.arrivalNote(
          visit.arrivedDistanceM === null ? t.teamVisit.placeUnknown : t.teamVisit.metresAway(visit.arrivedDistanceM)
        )}
        value={visit.arrivalNote}
      />
      <FactRow label={t.teamVisit.papers} value={visit.status === "Done" ? String(visit.papers ?? 0) : null} />
      {visit.refusals.map((refusal, index) => (
        <FactRow key={index} label={`${t.teamVisit.couldNotGo}: ${refusal.name}`} value={refusal.note} />
      ))}
      <FactRow label={t.teamVisit.reason} value={visit.status === "On hold" ? visit.holdReason : visit.note} />
    </View>
  );
}
