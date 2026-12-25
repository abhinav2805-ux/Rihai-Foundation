import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";

import { IdFileField } from "@/components/id-file-field";
import { LocationFields } from "@/components/location-fields";
import { Button, TextButton } from "@/components/ui/button";
import { ListState, PageIntro } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { CheckboxRow } from "@/components/ui/selection";
import { useOnboarding } from "@/context/onboarding";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { listStates } from "@/services/locations";
import { peekRegisterProof } from "@/services/register-proof";
import type { Attachment } from "@/types";

export default function AdvocateDetails() {
  const t = useT();
  const { phone, advocate, update } = useOnboarding();
  const { items: states, isLoading, error, reload } = useRemoteList(listStates);
  const [fullName, setFullName] = useState(advocate?.fullName ?? "");
  const [location, setLocation] = useState({ state: advocate?.state ?? "", district: advocate?.district ?? "" });
  const [barState, setBarState] = useState(advocate?.barState ?? "");
  const [enrollment, setEnrollment] = useState(advocate?.enrollment ?? "");
  const [idCard, setIdCard] = useState<Attachment | null>(advocate?.idCard ?? null);
  const [agree, setAgree] = useState(!!advocate?.agree);

  useEffect(() => {
    if (!barState && location.state) setBarState(location.state);
  }, [barState, location.state]);

  // Keep the draft so Terms and Privacy can be opened without losing what was typed.
  useEffect(() => {
    update({
      advocate: {
        fullName,
        state: location.state,
        district: location.district,
        barState,
        enrollment,
        idCard,
        agree,
      },
    });
  }, [fullName, location.state, location.district, barState, enrollment, idCard, agree]);

  if (!phone || !peekRegisterProof()) return <Redirect href="/phone" />;

  const valid =
    fullName.trim().length > 1 &&
    !!location.state &&
    !!location.district &&
    !!barState &&
    enrollment.trim().length > 0 &&
    !!idCard &&
    agree;

  function next() {
    if (!idCard || !agree) return;
    update({
      advocate: {
        fullName: fullName.trim(),
        state: location.state,
        district: location.district,
        barState,
        enrollment: enrollment.trim(),
        idCard,
        agree: true,
      },
    });
    router.push("/advocate-pin");
  }

  return (
    <Screen
      header={<BackHeader />}
      footer={<Button label={t.common.continue} trailingIcon="arrow-right" onPress={next} disabled={!valid} />}
    >
      <PageIntro title={t.advocate.title} subtitle={t.advocate.subtitle} />
      <TextField label={t.details.fullName} required value={fullName} onChangeText={setFullName} autoCapitalize="words" />
      <LocationFields state={location.state} district={location.district} onChange={setLocation} />
      <ListState isLoading={isLoading} error={error} onRetry={reload}>
        <SelectField
          label={t.advocate.barState}
          required
          value={barState}
          placeholder={t.location.statePlaceholder}
          options={states.map(({ name }) => ({ value: name, label: name }))}
          onChange={setBarState}
        />
      </ListState>
      <TextField
        label={t.advocate.enrollment}
        required
        placeholder={t.advocate.enrollmentPlaceholder}
        value={enrollment}
        onChangeText={setEnrollment}
        autoCapitalize="characters"
      />
      <IdFileField
        label={t.advocate.idCard}
        hint={t.advocate.idHint}
        chooseLabel={t.advocate.chooseId}
        file={idCard}
        onChange={setIdCard}
      />
      <CheckboxRow checked={agree} onToggle={() => setAgree(!agree)} label={t.advocate.agree} />
      <TextButton
        label={t.advocate.readTerms}
        underline
        onPress={() => router.push("/terms-of-use")}
        className="self-start"
      />
      <TextButton
        label={t.privacy.readPolicy}
        underline
        onPress={() => router.push("/info/privacy-policy")}
        className="mb-2 self-start"
      />
    </Screen>
  );
}
