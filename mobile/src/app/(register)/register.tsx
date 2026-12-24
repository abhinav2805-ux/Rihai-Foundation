import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useState } from "react";

import { LocationFields } from "@/components/location-fields";
import { Button } from "@/components/ui/button";
import { Notice, PageIntro } from "@/components/ui/display";
import { TextField, VerifiedBadge } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useOnboarding } from "@/context/onboarding";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";
import { maskPhone } from "@/utils/format";

/** CL-01. The details are sent together with the PIN on the next screen. */
export default function Register() {
  const t = useT();
  const { session } = useSession();
  const { consent, details, update } = useOnboarding();
  const [fullName, setFullName] = useState(details?.fullName ?? "");
  const [location, setLocation] = useState({
    state: details?.state ?? "",
    district: details?.district ?? "",
  });

  // Consent lives in memory, so ask again if the app was restarted.
  if (!consent.termsVersion || !consent.privacyAccepted) return <Redirect href="/terms" />;

  const valid = fullName.trim().length > 1 && !!location.state && !!location.district;

  function next() {
    update({ details: { fullName: fullName.trim(), ...location } });
    router.push("/create-pin");
  }

  return (
    <Screen
      header={<BackHeader />}
      footer={
        <Button label={t.common.continue} trailingIcon="arrow-right" onPress={next} disabled={!valid} />
      }
    >
      <PageIntro
        icon={<Feather name="user" size={32} color={colors.ink} />}
        title={t.details.title}
        subtitle={t.details.subtitle}
      />

      <TextField
        label={t.details.fullName}
        required
        placeholder={t.details.fullNamePlaceholder}
        autoCapitalize="words"
        autoComplete="name"
        value={fullName}
        onChangeText={setFullName}
      />
      <TextField
        label={t.phoneField.label}
        value={maskPhone(session?.phone ?? "")}
        locked
        trailing={<VerifiedBadge label={t.common.verified} />}
      />
      <LocationFields state={location.state} district={location.district} onChange={setLocation} />
      <Notice icon="info" text={t.details.locationNotice} />
    </Screen>
  );
}
