import { Redirect, router } from "expo-router";
import { useState } from "react";

import { IdFileField } from "@/components/id-file-field";
import { LocationFields } from "@/components/location-fields";
import { Button, TextButton } from "@/components/ui/button";
import { PageIntro } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { CheckboxRow } from "@/components/ui/selection";
import { useOnboarding } from "@/context/onboarding";
import { useT } from "@/i18n";
import { peekRegisterProof } from "@/services/register-proof";
import type { Attachment, Language, SathiDetails } from "@/types";

export default function SathiDetails() {
  const t = useT();
  const { phone, sathi, update } = useOnboarding();
  const [fullName, setFullName] = useState(sathi?.fullName ?? "");
  const [location, setLocation] = useState({ state: sathi?.state ?? "", district: sathi?.district ?? "" });
  const [trainingLanguage, setTrainingLanguage] = useState<Language>(sathi?.trainingLanguage ?? "hi");
  const [idKind, setIdKind] = useState<SathiDetails["idKind"]>(sathi?.idKind ?? "aadhaar");
  const [idCard, setIdCard] = useState<Attachment | null>(sathi?.idCard ?? null);
  const [agree, setAgree] = useState(!!sathi?.agree);

  if (!phone || !peekRegisterProof()) return <Redirect href="/phone" />;

  const valid =
    fullName.trim().length > 1 && !!location.state && !!location.district && !!idCard && agree;

  function next() {
    if (!idCard || !agree) return;
    update({
      sathi: {
        fullName: fullName.trim(),
        state: location.state,
        district: location.district,
        trainingLanguage,
        idKind,
        idCard,
        agree: true,
      },
    });
    router.push("/sathi-pin");
  }

  return (
    <Screen
      header={<BackHeader />}
      footer={<Button label={t.common.continue} trailingIcon="arrow-right" onPress={next} disabled={!valid} />}
    >
      <PageIntro title={t.sathi.title} subtitle={t.sathi.subtitle} />
      <TextField label={t.details.fullName} required value={fullName} onChangeText={setFullName} autoCapitalize="words" />
      <LocationFields state={location.state} district={location.district} onChange={setLocation} />
      <SelectField
        label={t.intern.trainingLanguage}
        required
        value={trainingLanguage}
        placeholder={t.intern.trainingLanguage}
        options={[
          { value: "hi", label: t.intern.hindi },
          { value: "en", label: t.intern.english },
        ]}
        onChange={(value) => setTrainingLanguage(value as Language)}
      />
      <SelectField
        label={t.sathi.idKind}
        required
        value={idKind}
        placeholder={t.sathi.idKind}
        options={[
          { value: "aadhaar", label: t.sathi.aadhaar },
          { value: "driving_licence", label: t.sathi.licence },
        ]}
        onChange={(value) => setIdKind(value as SathiDetails["idKind"])}
      />
      <IdFileField
        label={idKind === "aadhaar" ? t.sathi.aadhaar : t.sathi.licence}
        hint={t.sathi.idHint}
        chooseLabel={t.sathi.chooseId}
        file={idCard}
        onChange={setIdCard}
      />
      <CheckboxRow checked={agree} onToggle={() => setAgree(!agree)} label={t.sathi.agree} />
      <TextButton
        label={t.sathi.readTerms}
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
