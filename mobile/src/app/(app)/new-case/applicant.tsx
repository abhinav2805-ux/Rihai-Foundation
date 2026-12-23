import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { CaseStep } from "@/components/case-step";
import { LocationFields } from "@/components/location-fields";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { Notice, PageIntro } from "@/components/ui/display";
import { TextField, VerifiedBadge } from "@/components/ui/fields";
import { useCaseDraft } from "@/context/case-draft";
import { useSession } from "@/context/session";
import { colors } from "@/theme/colors";
import { maskPhone } from "@/utils/format";

/** CL-08 */
export default function ApplicantDetails() {
  const { session } = useSession();
  const { draft, update, save } = useCaseDraft();
  const profile = session?.profile;
  const [fullName, setFullName] = useState(draft.applicant?.fullName ?? profile?.fullName ?? "");
  const [alternatePhone, setAlternatePhone] = useState(draft.applicant?.alternatePhone ?? "");
  const [location, setLocation] = useState({
    state: draft.applicant?.state ?? profile?.state ?? "",
    district: draft.applicant?.district ?? profile?.district ?? "",
  });

  if (!draft.beneficiaryKind) return <Redirect href="/new-case" />;

  const forSelf = draft.beneficiaryKind === "myself";
  const badAlternate = alternatePhone.length > 0 && !/^[6-9]\d{9}$/.test(alternatePhone);
  const valid =
    fullName.trim().length > 1 &&
    !!location.state &&
    !!location.district.trim() &&
    !badAlternate;

  function keep() {
    return update({ applicant: { fullName, alternatePhone, ...location } });
  }

  async function next() {
    await save(keep());
    router.push(forSelf ? "/new-case/saved" : "/new-case/beneficiary");
  }

  async function saveAndExit() {
    await save(keep());
    router.dismissTo("/home");
  }

  return (
    <CaseStep step={1}>
      <PageIntro
        icon={<Feather name="user" size={32} color={colors.ink} />}
        title="Applicant details"
        subtitle="Verify or update your contact information as the case applicant."
      />

      <Notice
        icon="shield"
        boxed
        text="Pre-filled from your registered account profile. Updates here apply directly to this case submission."
      />

      <View className="my-5 flex-row items-center justify-between rounded-lg bg-subtle p-4">
        <View className="flex-1">
          <AppText size="micro" tone="muted" className="uppercase tracking-wider">
            Applicant representation
          </AppText>
          <AppText weight="semibold">
            {forSelf ? "Self (Primary Beneficiary)" : "On behalf of another person"}
          </AppText>
        </View>
        <View className="rounded bg-ink px-2 py-1">
          <AppText size="micro" tone="inverse">
            Confirmed
          </AppText>
        </View>
      </View>

      <TextField
        label="Full name"
        required
        autoCapitalize="words"
        value={fullName}
        onChangeText={setFullName}
      />
      <TextField
        label="Mobile number"
        required
        value={maskPhone(session?.phone ?? "")}
        locked
        trailing={<VerifiedBadge />}
        helper="Registered phone number used for judicial notifications & SMS alerts."
      />
      <TextField
        label="Alternate contact number"
        optional
        prefix="+91"
        placeholder="10-digit number"
        keyboardType="number-pad"
        maxLength={10}
        value={alternatePhone}
        onChangeText={(text) => setAlternatePhone(text.replace(/\D/g, ""))}
        error={
          badAlternate && alternatePhone.length === 10
            ? "Enter a valid Indian mobile number."
            : undefined
        }
      />
      <LocationFields state={location.state} district={location.district} onChange={setLocation} />

      <Button
        label={forSelf ? "Continue to Incident Details" : "Continue"}
        trailingIcon="arrow-right"
        onPress={next}
        disabled={!valid}
        className="mt-3"
      />
      <TextButton label="Save draft and exit" tone="muted" onPress={saveAndExit} className="mt-2" />
    </CaseStep>
  );
}
