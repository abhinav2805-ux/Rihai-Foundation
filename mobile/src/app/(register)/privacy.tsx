import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { PrivacyPoints } from "@/components/privacy-points";
import { Button, TextButton } from "@/components/ui/button";
import { PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { CheckboxRow } from "@/components/ui/selection";
import { useOnboarding } from "@/context/onboarding";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

/** COM-08 */
export default function PrivacyConsent() {
  const t = useT();
  const { consent, update } = useOnboarding();
  const { signOut } = useSession();
  const [accepted, setAccepted] = useState(consent.privacyAccepted);
  const [whatsapp, setWhatsapp] = useState(consent.whatsappUpdates);

  function agree() {
    update({ consent: { ...consent, privacyAccepted: true, whatsappUpdates: whatsapp } });
    router.push("/register");
  }

  return (
    <Screen header={<BackHeader />}>
      <PageIntro
        icon={<Feather name="shield" size={32} color={colors.ink} />}
        title={t.privacy.title}
        subtitle={t.privacy.subtitle}
      />
      <PrivacyPoints />
      <TextButton
        label={t.privacy.readPolicy}
        underline
        onPress={() => router.push("/info/privacy-policy")}
        className="mt-4 self-start"
      />

      <View className="mt-4 border-t border-line pt-4">
        <CheckboxRow checked={accepted} onToggle={() => setAccepted(!accepted)} label={t.privacy.consent} />
        <CheckboxRow
          checked={whatsapp}
          onToggle={() => setWhatsapp(!whatsapp)}
          label={t.privacy.whatsapp}
          hint={t.privacy.whatsappHint}
        />
        <Button
          label={t.privacy.agree}
          trailingIcon="arrow-right"
          disabled={!accepted}
          onPress={agree}
          className="mt-4"
        />
        <TextButton label={t.privacy.decline} underline tone="muted" onPress={signOut} />
      </View>
    </Screen>
  );
}
