import { Feather } from "@expo/vector-icons";
import Constants from "expo-constants";
import { router } from "expo-router";
import { ReactNode, Children } from "react";
import { Alert, Platform, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { ListRow, PageIntro, SectionLabel } from "@/components/ui/display";
import { VerifiedBadge } from "@/components/ui/fields";
import { Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";
import { maskPhone } from "@/utils/format";

function Group({ children }: { children: ReactNode }) {
  return (
    <View className="overflow-hidden rounded-xl border border-line">
      {Children.map(children, (child, index) => (
        <View className={index > 0 ? "border-t border-line" : ""}>{child}</View>
      ))}
    </View>
  );
}

/** CL-05 */
export default function Profile() {
  const { session, language, signOut } = useSession();
  const t = useT();
  const profile = session?.profile;
  const phone = maskPhone(session?.phone ?? "");

  function confirmLogout() {
    const message = "You will need your mobile number to sign in again.";
    // Alert has no buttons in the browser.
    if (Platform.OS === "web") {
      if (window.confirm(`Log out? ${message}`)) signOut();
      return;
    }
    Alert.alert("Log out?", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: () => signOut() },
    ]);
  }

  return (
    <Screen tabbed>
      <View className="mt-4">
        <PageIntro title="My profile" subtitle="Manage your account details and preferences." />
      </View>

      <View className="flex-row items-center rounded-xl border border-line bg-subtle p-4">
        <View className="h-14 w-14 items-center justify-center rounded-full border border-line bg-white">
          <Feather name="user" size={24} color={colors.ink} />
        </View>
        <View className="ml-4 flex-1">
          <View className="flex-row items-center">
            <AppText weight="semibold" className="shrink">
              {profile?.fullName}
            </AppText>
            <View className="ml-2 rounded bg-ink px-2">
              <AppText size="micro" tone="inverse">
                Client
              </AppText>
            </View>
          </View>
          <AppText size="caption" tone="muted">
            {phone}
          </AppText>
          <AppText size="caption" tone="muted">
            {profile?.district}, {profile?.state}
          </AppText>
        </View>
      </View>
      <TextButton
        label="Edit profile"
        icon="edit-2"
        onPress={() => router.push("/edit-profile")}
        className="mt-2"
      />

      <SectionLabel>Personal details</SectionLabel>
      <Group>
        <ListRow icon="user" caption="Full name" title={profile?.fullName ?? ""} />
        <ListRow
          icon="smartphone"
          caption="Mobile number"
          title={phone}
          trailing={<VerifiedBadge />}
        />
        <ListRow
          icon="map-pin"
          caption="State & District"
          title={`${profile?.state}, ${profile?.district}`}
        />
      </Group>

      <SectionLabel>Preferences</SectionLabel>
      <Group>
        <ListRow
          icon="globe"
          title="Application language"
          subtitle={language === "hi" ? "हिन्दी (Hindi)" : "English"}
          onPress={() => router.push("/app-language")}
        />
        <ListRow
          icon="message-circle"
          title={t.whatsappSetting.title}
          subtitle={t.whatsappSetting.subtitle}
          onPress={() => router.push("/whatsapp-updates")}
        />
        <ListRow
          icon="bell"
          title="Case notification alerts"
          subtitle="Not set up yet"
          onPress={() => router.push("/info/notification-settings")}
        />
      </Group>

      <SectionLabel>Support & foundation policies</SectionLabel>
      <Group>
        <ListRow
          icon="headphones"
          title="Help & Support"
          onPress={() => router.push("/info/help")}
        />
        <ListRow
          icon="file-text"
          title="Terms & Conditions"
          onPress={() => router.push("/terms-of-use")}
        />
        <ListRow
          icon="shield"
          title="Privacy & Consent"
          onPress={() => router.push("/info/privacy-policy")}
        />
      </Group>

      <TextButton label="Log out" icon="log-out" onPress={confirmLogout} className="mt-6" />
      <AppText size="caption" tone="muted" className="text-center">
        Rihai Foundation Client App • v{Constants.expoConfig?.version}
      </AppText>
    </Screen>
  );
}
