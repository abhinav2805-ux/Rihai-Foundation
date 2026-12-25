import { useCallback, useState } from "react";
import { View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { MemberPicker } from "@/components/team/member-picker";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, Notice, SectionLabel } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { confirmTeamVisit } from "@/services/team-visits";
import type { TeamVisitDetail } from "@/types/team-visit";

/** Who offered to go, and a way to choose anyone else. */
export function VisitOffers({ visit, onSaved }: { visit: TeamVisitDetail; onSaved: (next: TeamVisitDetail) => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fail = useCallback((cause: unknown) => setError(errorText(t, cause)), [t]);

  function choose(id: string, name: string) {
    run(async () => {
      if (!(await confirmAction(t.teamVisit.confirmPerson, t.teamVisit.confirmAsk(name), t.team.confirm, t.common.cancel))) return;
      setError(null);
      try {
        onSaved(await confirmTeamVisit(visit.id, id));
        setPicking(false);
      } catch (cause) {
        fail(cause);
      }
    });
  }

  return (
    <View>
      {visit.status === "Open" ? <SectionLabel>{t.teamVisit.whoOffered}</SectionLabel> : null}
      {visit.status === "Open" && visit.sensitive ? <Notice icon="alert-circle" text={t.teamVisit.sensitive} boxed /> : null}
      {visit.status === "Open" && !visit.sensitive && !visit.offers.length ? <Notice icon="info" text={t.teamVisit.nobodyOffered} boxed /> : null}
      {visit.offers.map((offer) => (
        <View key={offer.id} className="mb-3 rounded-xl border border-line p-4">
          <AppText weight="semibold">{offer.name}</AppText>
          <AppText size="small" tone="secondary" className="mb-3 mt-1">
            {[offer.district, offer.km ? t.teamVisit.km(offer.km) : null, t.teamVisit.openCases(offer.openCases)].filter(Boolean).join(" · ")}
          </AppText>
          <Button label={t.teamVisit.confirmPerson} loading={busy} onPress={() => choose(offer.id, offer.name)} />
        </View>
      ))}
      <ErrorText message={error} />
      <TextButton label={t.teamVisit.chooseOther} icon="users" onPress={() => setPicking(!picking)} />
      {picking ? (
        <MemberPicker
          role="volunteer"
          state={visit.state}
          district={visit.district}
          onError={fail}
          onPick={(member) => choose(member.id, member.name)}
        />
      ) : null}
    </View>
  );
}
