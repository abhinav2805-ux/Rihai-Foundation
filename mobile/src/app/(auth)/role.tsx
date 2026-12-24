import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { BackHeader, Screen } from "@/components/ui/screen";
import { OptionCard } from "@/components/ui/selection";
import { useOnboarding } from "@/context/onboarding";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

/** COM-04 */
export default function RoleSelection() {
  const t = useT();
  const { role, update } = useOnboarding();

  return (
    <Screen
      header={<BackHeader />}
      footer={
        <>
          <Button
            label={t.common.continue}
            trailingIcon="arrow-right"
            onPress={() => router.push("/phone")}
          />
          <TextButton
            label={t.role.helpChoosing}
            icon="help-circle"
            onPress={() => router.push("/info/choosing")}
            className="mt-1"
          />
        </>
      }
    >
      <AppText size="heading" tone="ink" className="mt-1" accessibilityRole="header">
        {t.role.title}
      </AppText>
      <AppText size="small" tone="secondary" className="mb-3 mt-1">
        {t.role.subtitle}
      </AppText>

      <OptionCard
        selected={role === "client"}
        onPress={() => update({ role: "client" })}
        icon={<MaterialCommunityIcons name="hand-heart-outline" size={24} color={colors.ink} />}
        title={t.role.clientTitle}
        description={t.role.clientDescription}
      />
      <OptionCard
        selected={role === "trainee"}
        onPress={() => update({ role: "trainee" })}
        icon={<MaterialCommunityIcons name="school-outline" size={24} color={colors.ink} />}
        title={t.role.internTitle}
        description={t.role.internDescription}
      />
      <OptionCard
        selected={role === "advocate"}
        onPress={() => update({ role: "advocate" })}
        icon={<MaterialCommunityIcons name="scale-balance" size={24} color={colors.ink} />}
        title={t.role.advocateTitle}
        description={t.role.advocateDescription}
      />
      <OptionCard
        selected={role === "volunteer"}
        onPress={() => update({ role: "volunteer" })}
        icon={<MaterialCommunityIcons name="account-heart-outline" size={24} color={colors.ink} />}
        title={t.role.sathiTitle}
        description={t.role.sathiDescription}
      />
    </Screen>
  );
}
