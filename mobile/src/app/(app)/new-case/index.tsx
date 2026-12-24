import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { View } from "react-native";

import { CaseStep } from "@/components/case-step";
import { Button } from "@/components/ui/button";
import { Notice, PageIntro } from "@/components/ui/display";
import { OptionCard } from "@/components/ui/selection";
import { useCaseDraft } from "@/context/case-draft";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

/** CL-07 */
export default function WhoNeedsHelp() {
  const { draft, update } = useCaseDraft();
  const t = useT();

  return (
    <CaseStep step={1}>
      <PageIntro
        icon={<MaterialCommunityIcons name="hand-heart-outline" size={34} color={colors.ink} />}
        title={t.family.whoNeedsHelp}
        subtitle={t.family.whoNeedsHelpBody}
      />

      <OptionCard
        selected={draft.beneficiaryKind === "myself"}
        onPress={() => update({ beneficiaryKind: "myself" })}
        icon={<MaterialCommunityIcons name="account-outline" size={28} color={colors.ink} />}
        title={t.family.forMyself}
        description={t.family.forMyselfBody}
      />
      <OptionCard
        selected={draft.beneficiaryKind === "someone_else"}
        onPress={() => update({ beneficiaryKind: "someone_else" })}
        icon={<MaterialCommunityIcons name="account-multiple-outline" size={28} color={colors.ink} />}
        title={t.family.forSomeone}
        description={t.family.forSomeoneBody}
      />

      <Notice
        icon="shield"
        text={t.family.privacyUse}
      />

      <View className="mt-auto pt-6">
        <Button
          label={t.common.continue}
          trailingIcon="arrow-right"
          disabled={!draft.beneficiaryKind}
          onPress={() => router.push("/new-case/applicant")}
        />
      </View>
    </CaseStep>
  );
}
