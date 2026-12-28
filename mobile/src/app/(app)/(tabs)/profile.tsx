import { Feather } from "@expo/vector-icons";
import Constants from "expo-constants";
import { router } from "expo-router";
import { ReactNode, Children } from "react";
import { Alert, Platform, View } from "react-native";

import { DeleteAccount } from "@/components/delete-account";
import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { ListRow, PageIntro, SectionLabel } from "@/components/ui/display";
import { VerifiedBadge } from "@/components/ui/fields";
import { Screen } from "@/components/ui/screen";
import { languageOf } from "@/constants/languages";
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
    const message = t.logout.message;
    if (Platform.OS === "web") {
      if (window.confirm(`${t.logout.title} ${message}`)) signOut();
      return;
    }
    Alert.alert(t.logout.title, message, [
      { text: t.logout.cancel, style: "cancel" },
      { text: t.logout.confirm, style: "destructive", onPress: () => signOut() },
    ]);
  }

  return (
    <Screen tabbed>
      <View className="mt-4">
        <PageIntro title={t.family.myProfile} subtitle={t.family.myProfileSubtitle} />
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
                {t.family.client}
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
        label={t.family.editProfile}
        icon="edit-2"
        onPress={() => router.push("/edit-profile")}
        className="mt-2"
      />

      <SectionLabel>{t.family.personalDetails}</SectionLabel>
      <Group>
        <ListRow icon="user" caption={t.family.fullName} title={profile?.fullName ?? ""} />
        <ListRow
          icon="smartphone"
          caption={t.family.mobileNumber}
          title={phone}
          trailing={<VerifiedBadge />}
        />
        <ListRow
          icon="map-pin"
          caption={t.family.stateDistrict}
          title={`${profile?.state}, ${profile?.district}`}
        />
      </Group>

      <SectionLabel>{t.family.preferences}</SectionLabel>
      <Group>
        <ListRow
          icon="globe"
          title={t.family.appLanguage}
          subtitle={languageOf(language).name}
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
          title={t.family.alerts}
          subtitle={t.family.alertsUnset}
          onPress={() => router.push("/info/notification-settings")}
        />
      </Group>

      <SectionLabel>{t.family.supportPolicies}</SectionLabel>
      <Group>
        <ListRow
          icon="headphones"
          title={t.family.helpSupport}
          onPress={() => router.push("/info/help")}
        />
        <ListRow icon="file-text" title={t.family.terms} onPress={() => router.push("/terms-of-use")} />
        <ListRow
          icon="shield"
          title={t.family.privacy}
          onPress={() => router.push("/info/privacy-policy")}
        />
      </Group>

      <TextButton label={t.family.logOut} icon="log-out" onPress={confirmLogout} className="mt-6" />
      <DeleteAccount />
      <AppText size="caption" tone="muted" className="text-center">
        {t.family.version(Constants.expoConfig?.version ?? "")}
      </AppText>
    </Screen>
  );
}
