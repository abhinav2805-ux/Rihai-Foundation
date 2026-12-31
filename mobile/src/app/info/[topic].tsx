import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { Linking, View } from "react-native";

import { HelpContacts } from "@/components/help-contacts";
import { PrivacyPoints } from "@/components/privacy-points";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState, PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { PRIVACY_POLICY_URL } from "@/constants/legal";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";

export default function Info() {
  const t = useT();
  const { topic } = useLocalSearchParams<{ topic: string }>();
  const topics: Record<string, { title: string; subtitle: string; pending?: string }> = {
    "how-it-works": { title: t.family.howItWorks, subtitle: t.family.howItWorksSubtitle },
    choosing: { title: t.family.choosingTitle, subtitle: t.family.choosingBody },
    "privacy-policy": {
      title: t.family.privacyPolicy,
      subtitle: t.family.privacySummary,
    },
    "legal-awareness": {
      title: t.family.legalAwareness,
      subtitle: t.family.awarenessSubtitle,
      pending: t.family.awarenessPending,
    },
    help: { title: t.family.helpSupport, subtitle: t.family.helpSubtitle },
    advocate: {
      title: t.family.advocateAccess,
      subtitle: t.family.advocateAccessBody,
      pending: t.family.advocatePending,
    },
    "notification-settings": {
      title: t.family.alerts,
      subtitle: t.family.alertsBody,
      pending: t.family.alertsPending,
    },
    "change-number": {
      title: t.family.changeNumber,
      subtitle: t.family.changeNumberBody,
      pending: t.family.changeNumberPending,
    },
  };
  const content = topics[topic] ?? { title: t.family.notFound, subtitle: t.family.notFoundBody };

  return (
    <Screen header={<BackHeader />}>
      <PageIntro title={content.title} subtitle={content.subtitle} />

      {topic === "how-it-works" ? (
        <View className="gap-6">
          {t.welcome.features.map((feature, index) => (
            <View key={feature.title} className="flex-row">
              <Feather name={index === 0 ? "file-text" : index === 1 ? "users" : "git-commit"} size={24} color={colors.ink} />
              <View className="ml-4 flex-1">
                <AppText weight="semibold">
                  {index + 1}. {feature.title}
                </AppText>
                <AppText size="small" tone="muted">
                  {feature.description}
                </AppText>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {topic === "privacy-policy" ? (
        <View className="mb-6 gap-6">
          <PrivacyPoints />
          <Button
            label={t.privacy.readPolicy}
            icon="external-link"
            onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)}
          />
        </View>
      ) : null}

      {topic === "help" ? <HelpContacts /> : null}

      {content.pending ? (
        <EmptyState icon="clock" title={t.family.comingSoon} message={content.pending} />
      ) : null}
    </Screen>
  );
}
