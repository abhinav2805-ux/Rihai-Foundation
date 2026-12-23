import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { PrivacyPoints } from "@/components/privacy-points";
import { AppText } from "@/components/ui/app-text";
import { EmptyState, PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { FEATURES } from "@/constants/options";
import { colors } from "@/theme/colors";

type Topic = {
  title: string;
  subtitle: string;
  /** Shown when the foundation has not supplied the content yet. */
  pending?: string;
};

const TOPICS: Record<string, Topic> = {
  "how-it-works": {
    title: "How it works",
    subtitle: "Understand the assistance process.",
  },
  choosing: {
    title: "Need help choosing?",
    subtitle:
      "Choose “I need legal assistance” to request support for yourself or a family member. Choose “I am an advocate” to help people as a legal professional.",
  },
  "privacy-policy": {
    title: "Privacy Policy",
    subtitle: "A summary of how your information is handled.",
    pending: "The full Privacy Policy has not been published yet.",
  },
  "legal-awareness": {
    title: "Legal awareness",
    subtitle: "Understand your legal rights.",
    pending: "Articles will appear here once they are published.",
  },
  help: {
    title: "Help & Support",
    subtitle: "Connect with our support team.",
    pending: "Support contact details have not been published yet.",
  },
  advocate: {
    title: "Advocate access",
    subtitle: "Join the foundation and help people access legal assistance.",
    pending: "Advocate registration is not available in the app yet.",
  },
  "notification-settings": {
    title: "Case notification alerts",
    subtitle: "Alerts about your cases.",
    pending: "Push notifications are not set up yet. Check the Updates tab for case news.",
  },
  "change-number": {
    title: "Change mobile number",
    subtitle: "Your mobile number is how you sign in.",
    pending: "Changing your number is not available yet.",
  },
};

export default function Info() {
  const { topic } = useLocalSearchParams<{ topic: string }>();
  const content = TOPICS[topic] ?? {
    title: "Not found",
    subtitle: "This page does not exist.",
  };

  return (
    <Screen header={<BackHeader />}>
      <PageIntro title={content.title} subtitle={content.subtitle} />

      {topic === "how-it-works" ? (
        <View className="gap-6">
          {FEATURES.map((feature, index) => (
            <View key={feature.title} className="flex-row">
              <Feather name={feature.icon} size={24} color={colors.ink} />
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
        <View className="mb-6">
          <PrivacyPoints />
        </View>
      ) : null}

      {content.pending ? (
        <EmptyState icon="clock" title="Coming soon" message={content.pending} />
      ) : null}
    </Screen>
  );
}
