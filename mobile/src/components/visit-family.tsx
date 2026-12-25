import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { View } from "react-native";

import { VisitTrackMap } from "@/components/visit-track-map";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ErrorText, Notice } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { errorText, useT } from "@/i18n";
import { cancelCaseVisit, type CaseVisit } from "@/services/visits";
import { colors } from "@/theme/colors";

function kmBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h))) * 2) / 2;
}

export function VisitFamily({ visit, caseRef, onChanged }: { visit: CaseVisit; caseRef: string; onChanged: () => void }) {
  const t = useT();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const labels: Record<string, string> = {
    registered: t.family.visitStepRegistered,
    searching: t.family.visitStepSearching,
    assigned: t.family.visitStepAssigned,
    on_the_way: t.family.visitStepWay,
    arrived: t.family.visitStepArrived,
    code: t.family.visitStepCode,
    papers: t.family.visitStepPapers,
  };
  const current = visit.steps.findIndex((step) => !step.done);
  const late = visit.status === "Open" && !!visit.slotStart && new Date(visit.slotStart).getTime() < Date.now();
  const canCancel = visit.status === "Open" || visit.status === "Accepted" || visit.status === "On hold";
  const home = visit.familyLat != null && visit.familyLng != null ? { lat: visit.familyLat, lng: visit.familyLng } : null;
  const ageMin = visit.position ? Math.max(0, Math.round((Date.now() - new Date(visit.position.at).getTime()) / 60000)) : 0;

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await cancelCaseVisit(caseRef, reason);
      onChanged();
    } catch (cause) {
      setError(errorText(t, cause));
    }
    setBusy(false);
  }

  return (
    <View>
      {visit.status === "Cancelled" ? <Notice icon="info" text={t.family.visitCancelled} boxed /> : null}
      {visit.status === "On hold" ? <Notice icon="pause" text={t.family.visitOnHold} boxed /> : null}
      {late ? <Notice icon="clock" text={t.family.visitNobody} boxed /> : null}
      {visit.steps.map((step, index) => {
        const state = step.done ? t.family.visitStepDone : index === current ? t.family.visitStepNow : t.family.visitStepNext;
        return (
          <View key={step.key} className="mt-3 flex-row items-center">
            <Feather name={step.done ? "check-circle" : index === current ? "clock" : "circle"} size={18} color={colors.ink} />
            <View className="ml-3 flex-1">
              <AppText size="small">{labels[step.key] ?? step.key}</AppText>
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
      <View className="mt-4 rounded-lg bg-subtle p-4">
        {visit.status === "Arrived" && visit.code ? (
          <>
            <AppText size="title">{visit.code}</AppText>
            <AppText size="small" className="mt-2">
              {t.family.visitCodeGive}
            </AppText>
          </>
        ) : (
          <>
            <Feather name="lock" size={18} color={colors.ink} />
            <AppText size="small" className="mt-2">
              {t.family.visitCodeWait}
            </AppText>
          </>
        )}
      </View>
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
