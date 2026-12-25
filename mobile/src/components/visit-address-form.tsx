import { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { VisitMap, type MapPin } from "@/components/visit-map";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, Notice } from "@/components/ui/display";
import { TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import type { VisitDraft } from "@/context/visit-ask";
import { useT } from "@/i18n";
import { areaFromPin, askVisitLocation, currentVisitPin, startPinForDistrict, type LocationProblem } from "@/services/visit-location";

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
  onSave: (visit: VisitDraft) => Promise<void>;
  onWithout: () => Promise<void> | void;
}) {
  const t = useT();
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<LocationProblem | null>(null);
  const [pin, setPin] = useState<MapPin>({ lat: initial?.lat ?? 22.9734, lng: initial?.lng ?? 78.6569 });
  const [accuracy, setAccuracy] = useState<number | undefined>(initial?.accuracy);
  const [house, setHouse] = useState(initial?.house ?? "");
  const [area, setArea] = useState(initial?.area ?? "");
  const [landmark, setLandmark] = useState(initial?.landmark ?? "");
  const [pinCode, setPinCode] = useState(initial?.pinCode ?? "");
  const [error, setError] = useState<string | null>(null);
  const geoBusy = useRef(false);
  const geoQueued = useRef<MapPin | null>(null);

  useEffect(() => {
    void (async () => {
      const issue = await askVisitLocation();
      setProblem(issue);
      if (!initial) setPin(await startPinForDistrict(place.state, place.district));
      setReady(true);
    })();
  }, [place.state, place.district, initial]);

  async function fillFromPin(next: MapPin) {
    if (geoBusy.current) {
      geoQueued.current = next;
      return;
    }
    geoBusy.current = true;
    try {
      const found = await areaFromPin(next.lat, next.lng);
      if (found.area) setArea(found.area);
      if (found.pinCode) setPinCode(found.pinCode);
    } catch {
      // The user can type the area and PIN code.
    } finally {
      geoBusy.current = false;
      const queued = geoQueued.current;
      geoQueued.current = null;
      if (queued) void fillFromPin(queued);
    }
  }

  async function useMine() {
    setError(null);
    const issue = await askVisitLocation();
    setProblem(issue);
    if (issue) return;
    try {
      const here = await currentVisitPin();
      setPin({ lat: here.lat, lng: here.lng });
      setAccuracy(here.accuracy);
      await fillFromPin(here);
    } catch {
      setProblem("signal");
    }
  }

  async function saveAddress() {
    if (!house.trim()) return setError(t.family.visitNeedHouse);
    if (!area.trim()) return setError(t.family.visitNeedArea);
    if (!/^[0-9]{6}$/.test(pinCode.trim())) return setError(t.family.visitNeedPin);
    await onSave({
      lat: pin.lat,
      lng: pin.lng,
      accuracy,
      house: house.trim(),
      area: area.trim(),
      landmark: landmark.trim(),
      pinCode: pinCode.trim(),
    });
  }

  const problemText =
    problem === "denied" ? t.family.visitDenied : problem === "gps" ? t.family.visitGpsOff : problem === "signal" ? t.family.visitNoSignal : null;

  return (
    <Screen
      header={<BackHeader />}
      footer={
        <>
          <ErrorText message={error} />
          <Button label={t.family.visitSaveAddress} onPress={() => void saveAddress()} disabled={!ready} />
          <TextButton label={withoutLabel} tone="muted" onPress={() => void onWithout()} className="mt-1" />
        </>
      }
    >
      <AppText size="title">{t.family.visitAsk}</AppText>
      <Notice icon="map-pin" text={t.family.visitWhy} boxed />
      {!ready ? <AppText className="mt-4">{t.common.loading}</AppText> : null}
      {problemText ? <AppText size="small" className="mt-3">{problemText}</AppText> : null}
      {ready && problem ? <Button label={t.family.visitAllow} onPress={() => void useMine()} className="mt-3" /> : null}
      {ready ? (
        <View className="mt-4">
          <VisitMap
            pin={pin}
            onMoved={(next) => {
              setPin(next);
              void fillFromPin(next);
            }}
          />
          <Button label={t.family.visitUseMine} onPress={() => void useMine()} className="mb-4" />
          <TextField label={t.family.visitHouse} required value={house} onChangeText={setHouse} />
          <TextField label={t.family.visitArea} required value={area} onChangeText={setArea} />
          <TextField label={t.family.visitLandmark} optional value={landmark} onChangeText={setLandmark} />
          <TextField label={t.family.visitPin} required value={pinCode} onChangeText={setPinCode} keyboardType="number-pad" maxLength={6} />
        </View>
      ) : null}
    </Screen>
  );
}
