import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { View } from "react-native";

import { CaseStep } from "@/components/case-step";
import { Button } from "@/components/ui/button";
import { Notice, PageIntro } from "@/components/ui/display";
import { OptionCard } from "@/components/ui/selection";
import { useCaseDraft } from "@/context/case-draft";
import { colors } from "@/theme/colors";

/** CL-07 */
export default function WhoNeedsHelp() {
  const { draft, update } = useCaseDraft();

  return (
    <CaseStep step={1}>
      <PageIntro
        icon={<MaterialCommunityIcons name="hand-heart-outline" size={34} color={colors.ink} />}
        title="Who needs legal assistance?"
        subtitle="Tell us who you are submitting this case for."
      />

      <OptionCard
        selected={draft.beneficiaryKind === "myself"}
        onPress={() => update({ beneficiaryKind: "myself" })}
        icon={<MaterialCommunityIcons name="account-outline" size={28} color={colors.ink} />}
        title="For myself"
        description="I need assistance with my own legal matter."
      />
      <OptionCard
        selected={draft.beneficiaryKind === "someone_else"}
        onPress={() => update({ beneficiaryKind: "someone_else" })}
        icon={<MaterialCommunityIcons name="account-multiple-outline" size={28} color={colors.ink} />}
        title="For someone else"
        description="I am requesting assistance on behalf of a family member or another person."
      />

      <Notice
        icon="shield"
        text="Your information will only be used for authorized case-related purposes, as described in our Privacy Policy."
      />

      <View className="mt-auto pt-6">
        <Button
          label="Continue"
          trailingIcon="arrow-right"
          disabled={!draft.beneficiaryKind}
          onPress={() => router.push("/new-case/applicant")}
        />
      </View>
    </CaseStep>
  );
}
