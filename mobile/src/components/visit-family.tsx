import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { VisitTrackMap } from "@/components/visit-track-map";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ErrorText, ListRow, Notice } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { useSession } from "@/context/session";
import { useVisitAsk } from "@/context/visit-ask";
import { errorText, useT } from "@/i18n";
import { getCase } from "@/services/cases";
import { cancelVisit, type HomeVisit } from "@/services/visits";
import { colors } from "@/theme/colors";
import { visitNow, visitStepLabel } from "@/utils/visit-steps";
import { SLOT_HOURS, visitDayLabel, visitSlotLabel } from "@/utils/visit-time";

function kmBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h))) * 2) / 2;
}

export function VisitFamily({ visit, onChanged }: { visit: HomeVisit; onChanged: () => void }) {
  const t = useT();
  const { language, session } = useSession();
  const { start } = useVisitAsk();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = visit.steps.findIndex((step) => !step.done);
  const canCancel = (visit.status === "Open" && !visit.askAgain) || visit.status === "Accepted" || visit.status === "On hold";
  const showCode = visit.status !== "On hold" && !visit.steps.some((step) => step.key === "code" && step.done);
  const slotHours =
    visit.slotStart && visit.slotEnd
      ? Math.round((new Date(visit.slotEnd).getTime() - new Date(visit.slotStart).getTime()) / 3_600_000)
      : SLOT_HOURS;
  const home = visit.familyLat != null && visit.familyLng != null ? { lat: visit.familyLat, lng: visit.familyLng } : null;
  const ageMin = visit.position ? Math.max(0, Math.round((Date.now() - new Date(visit.position.at).getTime()) / 60000)) : 0;

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await cancelVisit(visit.id, reason);
      onChanged();
    } catch (cause) {
      setError(errorText(t, cause));
    }
    setBusy(false);
  }

  async function askAgain() {
    setBusy(true);
    setError(null);
    try {
      const matter = visit.caseId ? (await getCase(visit.caseId)).caseInfo : null;
      if (matter?.appStatus === "closed") {
        setError(t.errors.caseClosed);
      } else {
        const place = matter ?? session?.profile;
        start(visit.caseId, place?.state ?? "", place?.district ?? "");
        router.push("/visit/address");
      }
    } catch (cause) {
      setError(errorText(t, cause));
    }
    setBusy(false);
  }

  if (visit.askAgain) {
    return (
      <View>
        <Notice icon="info" text={visitNow(t, visit)} boxed />
        <ErrorText message={error} />
        <Button label={t.family.visitAskAgain} icon="home" onPress={() => void askAgain()} loading={busy} className="mt-4" />
      </View>
    );
  }

  return (
    <View>
      <AppText size="title" className="mb-4" accessibilityRole="header">
        {t.family.visitCard}
      </AppText>
      {visit.status === "On hold" ? <Notice icon="pause" text={visitNow(t, visit)} boxed /> : null}
      <View className="mb-2 rounded-xl border border-line">
        {visit.slotStart ? (
          <ListRow
            icon="clock"
            caption={t.family.visitTime}
            title={visitDayLabel(visit.slotStart, language)}
            subtitle={visitSlotLabel(visit.slotStart, slotHours, language)}
          />
        ) : null}
        {visit.address ? (
          <View className="border-t border-line">
            <ListRow icon="map-pin" caption={t.family.visitAddress} title={visit.address} />
          </View>
        ) : null}
      </View>
      {visit.steps.map((step, index) => {
        const state = step.done ? t.family.visitStepDone : index === current ? t.family.visitStepNow : t.family.visitStepNext;
        return (
          <View key={step.key} className="mt-3 flex-row items-center">
            <Feather name={step.done ? "check-circle" : index === current ? "clock" : "circle"} size={18} color={colors.ink} />
            <View className="ml-3 flex-1">
              <AppText size="small">{visitStepLabel(t, step.key)}</AppText>
              {step.key === "assigned" && visit.sathiName ? <AppText size="small">{visit.sathiName}</AppText> : null}
              <AppText size="caption" tone="muted">
                {state}
              </AppText>
            </View>
          </View>
        );
      })}
      {visit.status === "On the way" && home ? (
        <View className="mt-4">
          <VisitTrackMap home={home} sathi={visit.position} />
          {visit.position ? (
            <AppText size="small">{t.family.visitAboutKm(String(kmBetween(home, visit.position)))}</AppText>
          ) : null}
          {visit.position && ageMin >= 1 ? <AppText size="caption">{t.family.visitLastSeen(ageMin)}</AppText> : null}
        </View>
      ) : null}
      {showCode ? (
        <View className="mt-4 rounded-lg bg-subtle p-4">
          {visit.code ? (
            <AppText size="title">{visit.code}</AppText>
          ) : (
            <Feather name="lock" size={18} color={colors.ink} />
          )}
          <AppText size="small" className="mt-2">
            {visit.code ? t.family.visitCodeGive : t.family.visitCodeWait}
          </AppText>
        </View>
      ) : null}
      {canCancel ? (
        <View className="mt-4">
          <TextField label={t.family.visitCancelReason} value={reason} onChangeText={setReason} />
          <ErrorText message={error} />
          <Button label={t.family.visitCancel} onPress={() => void cancel()} loading={busy} disabled={!reason.trim()} />
        </View>
      ) : null}
    </View>
  );
}
