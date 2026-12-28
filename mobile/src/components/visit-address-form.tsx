import { useState } from "react";
import { Platform, View } from "react-native";

import { VisitMap } from "@/components/visit-map";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, Notice } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import type { VisitDraft } from "@/context/visit-ask";
import { useVisitPlace } from "@/hooks/use-visit-place";
import { errorText, useT } from "@/i18n";

export function VisitAddressForm({
  place,
  initial,
  withoutLabel,
  onSave,
  onWithout,
}: {
  place: { state: string; district: string };
  initial: VisitDraft | null;
  withoutLabel: string;
  onSave: (visit: VisitDraft) => Promise<void> | void;
  onWithout: () => Promise<void> | void;
}) {
  const t = useT();
  const [house, setHouse] = useState(initial?.house ?? "");
  const [area, setArea] = useState(initial?.area ?? "");
  const [landmark, setLandmark] = useState(initial?.landmark ?? "");
  const [pinCode, setPinCode] = useState(initial?.pinCode ?? "");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { pin, accuracy, placed, ready, locating, problem, move, useMine } = useVisitPlace({
    initial,
    district: place,
    onAddress: (found) => {
      if (found.area) setArea(found.area);
      if (found.pinCode) setPinCode(found.pinCode);
    },
  });

  async function send(action: () => Promise<void> | void) {
    setError(null);
    setSending(true);
    try {
      await action();
    } catch (cause) {
      setError(errorText(t, cause));
    }
    setSending(false);
  }

  async function saveAddress() {
    if (!placed) return setError(Platform.OS === "web" ? t.family.visitNeedPlaceWeb : t.family.visitNeedPlace);
    if (!house.trim()) return setError(t.family.visitNeedHouse);
    if (!area.trim()) return setError(t.family.visitNeedArea);
    if (!/^[0-9]{6}$/.test(pinCode.trim())) return setError(t.family.visitNeedPin);
    await send(() =>
      onSave({
        lat: pin.lat,
        lng: pin.lng,
        accuracy,
        house: house.trim(),
        area: area.trim(),
        landmark: landmark.trim(),
        pinCode: pinCode.trim(),
      })
    );
  }

  const problemText =
    problem === "denied" ? t.family.visitDenied : problem === "gps" ? t.family.visitGpsOff : problem === "signal" ? t.family.visitNoSignal : null;

  return (
    <Screen
      header={<BackHeader />}
      footer={
        <>
          <ErrorText message={error} />
          <Button label={t.family.visitSaveAddress} onPress={() => void saveAddress()} disabled={!ready} loading={sending} />
          <TextButton
            label={withoutLabel}
            tone="muted"
            onPress={() => {
              if (!sending) void send(onWithout);
            }}
            className="mt-1"
          />
        </>
      }
    >
      <AppText size="title" className="mb-4">
        {t.family.visitAddressTitle}
      </AppText>
      <Notice icon="map-pin" text={t.family.visitWhy} boxed />
      {!ready ? <AppText className="mt-4">{t.common.loading}</AppText> : null}
      {problemText ? <AppText size="small" className="mt-3">{problemText}</AppText> : null}
      {ready ? (
        <View className="mt-4">
          <VisitMap pin={pin} placed={placed} onMoved={move} />
          <Button
            label={t.family.visitUseMine}
            icon="crosshair"
            variant="inverse"
            onPress={() => void useMine()}
            loading={locating}
            className="mb-4 border border-ink"
          />
          <TextField voice label={t.family.visitHouse} required value={house} onChangeText={setHouse} />
          <TextField voice label={t.family.visitArea} required value={area} onChangeText={setArea} />
          <TextField voice label={t.family.visitLandmark} optional value={landmark} onChangeText={setLandmark} />
          <TextField label={t.family.visitPin} required value={pinCode} onChangeText={setPinCode} keyboardType="number-pad" maxLength={6} />
        </View>
      ) : null}
    </Screen>
  );
}
