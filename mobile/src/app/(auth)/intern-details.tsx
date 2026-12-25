import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";

import { LocationFields } from "@/components/location-fields";
import { Button, TextButton } from "@/components/ui/button";
import { PageIntro } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { CheckboxRow } from "@/components/ui/selection";
import { useOnboarding } from "@/context/onboarding";
import { useT } from "@/i18n";
import { peekRegisterProof } from "@/services/register-proof";
import type { Language } from "@/types";

export default function InternDetails() {
  const t = useT();
  const { phone, intern, update } = useOnboarding();
  const [fullName, setFullName] = useState(intern?.fullName ?? "");
  const [location, setLocation] = useState({ state: intern?.state ?? "", district: intern?.district ?? "" });
  const [college, setCollege] = useState(intern?.college ?? "");
  const [course, setCourse] = useState(intern?.course ?? "");
  const [trainingLanguage, setTrainingLanguage] = useState<Language>(intern?.trainingLanguage ?? "hi");
  const [agree, setAgree] = useState(!!intern?.agree);

  // Keep the draft so Terms and Privacy can be opened without losing what was typed.
  useEffect(() => {
    update({
      intern: {
        fullName,
        state: location.state,
        district: location.district,
        college,
        course,
        trainingLanguage,
        agree,
      },
    });
  }, [fullName, location.state, location.district, college, course, trainingLanguage, agree]);

  if (!phone || !peekRegisterProof()) return <Redirect href="/phone" />;

  const valid =
    fullName.trim().length > 1 &&
    !!location.state &&
    !!location.district &&
    college.trim().length > 1 &&
    course.trim().length > 1 &&
    agree;

  function next() {
    if (!agree) return;
    update({
      intern: {
        fullName: fullName.trim(),
        state: location.state,
        district: location.district,
        college: college.trim(),
        course: course.trim(),
        trainingLanguage,
        agree: true,
      },
    });
    router.push("/intern-pin");
  }

  return (
    <Screen
      header={<BackHeader />}
      footer={<Button label={t.common.continue} trailingIcon="arrow-right" onPress={next} disabled={!valid} />}
    >
      <PageIntro title={t.intern.title} subtitle={t.intern.subtitle} />
      <TextField label={t.details.fullName} required value={fullName} onChangeText={setFullName} autoCapitalize="words" />
      <LocationFields state={location.state} district={location.district} onChange={setLocation} />
      <TextField label={t.intern.college} required placeholder={t.intern.collegePlaceholder} value={college} onChangeText={setCollege} />
      <TextField label={t.intern.course} required placeholder={t.intern.coursePlaceholder} value={course} onChangeText={setCourse} />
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
      <CheckboxRow checked={agree} onToggle={() => setAgree(!agree)} label={t.intern.agree} />
      <TextButton
        label={t.intern.readTerms}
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
