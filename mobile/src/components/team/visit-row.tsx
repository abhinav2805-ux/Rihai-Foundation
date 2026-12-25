import { ListRow } from "@/components/ui/display";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import type { TeamVisitRow } from "@/types/team-visit";
import { visitDayLabel, visitHours, visitSlotLabel } from "@/utils/visit-time";

export function TeamVisitCard({ item, onPress }: { item: TeamVisitRow; onPress: () => void }) {
  const t = useT();
  const { language } = useSession();
  const when = item.slotStart
    ? `${visitDayLabel(item.slotStart, language)}, ${visitSlotLabel(item.slotStart, visitHours(item), language)}`
    : "";
  const place = [item.area, item.district].filter(Boolean).join(", ");
  return (
    <ListRow
      icon="home"
      caption={`${item.caseId ?? t.teamVisit.noMatter} · ${item.sathiName ?? t.teamVisit.offers(item.offers)}`}
      title={when}
      subtitle={place}
      onPress={onPress}
    />
  );
}
