import { Feather } from "@expo/vector-icons";
import { Redirect } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { LocationFields } from "@/components/location-fields";
import { Button } from "@/components/ui/button";
import { ErrorText, Notice, PageIntro } from "@/components/ui/display";
import { TextField, VerifiedBadge } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useOnboarding } from "@/context/onboarding";
import { useSession } from "@/context/session";
import { registerProfile } from "@/services/profile";
import { colors } from "@/theme/colors";
import { maskPhone } from "@/utils/format";

/** CL-01 */
export default function Register() {
  const { session, setProfile } = useSession();
  const { consent } = useOnboarding();
  const [fullName, setFullName] = useState("");
  const [location, setLocation] = useState({ state: "", district: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Consent lives in memory, so ask again if the app was restarted.
  if (!consent.termsVersion || !consent.privacyAccepted) return <Redirect href="/terms" />;

  const valid = fullName.trim().length > 1 && !!location.state && !!location.district.trim();

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      const profile = await registerProfile(
        {
          fullName: fullName.trim(),
          state: location.state,
          district: location.district.trim(),
        },
        consent
      );
      await setProfile(profile);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not complete registration.");
      setSaving(false);
    }
  }

  return (
    <Screen header={<BackHeader />}>
      <PageIntro
        icon={<Feather name="user" size={32} color={colors.ink} />}
        title="Let's get to know you."
        subtitle="Complete your basic profile to get started with Rihai Foundation."
      />

      <TextField
        label="Full name"
        required
        placeholder="Enter your full name"
        autoCapitalize="words"
        autoComplete="name"
        value={fullName}
        onChangeText={setFullName}
      />
      <TextField
        label="Mobile number"
        value={maskPhone(session?.phone ?? "")}
        locked
        trailing={<VerifiedBadge />}
      />
      <LocationFields state={location.state} district={location.district} onChange={setLocation} />
      <Notice icon="info" text="Your location helps us coordinate legal assistance in your area." />

      <View className="mt-auto pt-8">
        <ErrorText message={error} />
        <Button
          label="Complete Registration"
          trailingIcon="arrow-right"
          onPress={submit}
          disabled={!valid}
          loading={saving}
        />
      </View>
    </Screen>
  );
}
