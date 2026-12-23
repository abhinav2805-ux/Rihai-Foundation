import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { LocationFields } from "@/components/location-fields";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, Notice, PageIntro } from "@/components/ui/display";
import { TextField, VerifiedBadge } from "@/components/ui/fields";
import { BackHeader, goBack, Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { updateProfile } from "@/services/profile";
import { initials, maskPhone } from "@/utils/format";

/** CL-06 */
export default function EditProfile() {
  const { session, setProfile } = useSession();
  const profile = session?.profile;
  const [fullName, setFullName] = useState(profile?.fullName ?? "");
  const [location, setLocation] = useState({
    state: profile?.state ?? "",
    district: profile?.district ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changed =
    fullName.trim() !== profile?.fullName ||
    location.state !== profile?.state ||
    location.district.trim() !== profile?.district;
  const valid = fullName.trim().length > 1 && !!location.state && !!location.district.trim();

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const saved = await updateProfile({
        fullName: fullName.trim(),
        state: location.state,
        district: location.district.trim(),
      });
      await setProfile(saved);
      goBack();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save your changes.");
      setSaving(false);
    }
  }

  return (
    <Screen header={<BackHeader />}>
      <PageIntro title="Edit profile" subtitle="Keep your personal information up to date." />

      <View className="mb-5 h-20 w-20 items-center justify-center self-center rounded-full bg-subtle">
        <AppText size="title">{initials(fullName)}</AppText>
      </View>

      <TextField
        label="Full name"
        required
        placeholder="Legal full name"
        autoCapitalize="words"
        value={fullName}
        onChangeText={setFullName}
      />
      <TextField
        label="Mobile number"
        value={maskPhone(session?.phone ?? "")}
        locked
        trailing={<VerifiedBadge />}
      />
      <TextButton
        label="Change mobile number"
        underline
        onPress={() => router.push("/info/change-number")}
        className="-mt-5 mb-3 self-start"
      />
      <LocationFields state={location.state} district={location.district} onChange={setLocation} />
      <Notice
        icon="info"
        boxed
        text="Updating your profile location will not change the jurisdiction of your existing cases."
      />

      <View className="mt-6">
        <ErrorText message={error} />
        <Button
          label="Save changes"
          icon="check"
          onPress={save}
          disabled={!changed || !valid}
          loading={saving}
        />
        <TextButton label="Cancel" tone="muted" onPress={goBack} className="mt-2" />
      </View>
    </Screen>
  );
}
