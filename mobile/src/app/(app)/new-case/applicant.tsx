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
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";
import { maskPhone } from "@/utils/format";

/** CL-08 */
export default function ApplicantDetails() {
  const { session } = useSession();
  const t = useT();
  const { draft, update, save } = useCaseDraft();
  const profile = session?.profile;
  // The case is registered under the account name, so it is not edited here.
  const fullName = profile?.fullName ?? "";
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
    router.push(forSelf ? "/new-case/incident" : "/new-case/beneficiary");
  }

  async function saveAndExit() {
    await save(keep());
    router.dismissTo("/home");
  }

  return (
    <CaseStep
      step={1}
      footer={
        <>
          <Button
            label={forSelf ? t.family.continueIncident : t.common.continue}
            trailingIcon="arrow-right"
            onPress={next}
            disabled={!valid}
          />
          <TextButton label={t.family.saveDraft} tone="muted" onPress={saveAndExit} className="mt-1" />
        </>
      }
    >
      <PageIntro
        icon={<Feather name="user" size={32} color={colors.ink} />}
        title={t.family.applicantTitle}
        subtitle={t.family.applicantSubtitle}
      />

      <Notice
        icon="shield"
        boxed
        text={t.family.applicantPrefill}
      />

      <View className="my-5 flex-row items-center justify-between rounded-lg bg-subtle p-4">
        <View className="flex-1">
          <AppText size="micro" tone="muted" className="uppercase tracking-wider">
            {t.family.representation}
          </AppText>
          <AppText weight="semibold">
            {forSelf ? t.family.selfBeneficiary : t.family.onBehalf}
          </AppText>
        </View>
        <View className="rounded bg-ink px-2 py-1">
          <AppText size="micro" tone="inverse">
            {t.family.confirmed}
          </AppText>
        </View>
      </View>

      <TextField
        label={t.family.fullName}
        required
        value={fullName}
        locked
      />
      <TextField
        label={t.family.mobileNumber}
        required
        value={maskPhone(session?.phone ?? "")}
        locked
        trailing={<VerifiedBadge />}
        helper={t.family.phoneHelper}
      />
      <TextField
        label={t.family.alternatePhone}
        optional
        prefix="+91"
        placeholder={t.family.tenDigit}
        keyboardType="number-pad"
        maxLength={10}
        value={alternatePhone}
        onChangeText={(text) => setAlternatePhone(text.replace(/\D/g, ""))}
        error={
          badAlternate && alternatePhone.length === 10
            ? t.phoneField.invalid
            : undefined
        }
      />
      <LocationFields state={location.state} district={location.district} onChange={setLocation} />
    </CaseStep>
  );
}
