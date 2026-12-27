import { router } from "expo-router";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ListRow, SectionLabel } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";

export default function TeamMore() {
  const t = useT();
  const { session, signOut } = useSession();

  return (
    <Screen tabbed wide footer={<Button label={t.common.signOut} onPress={() => signOut()} />}>
      <SectionLabel>{t.team.moreTitle}</SectionLabel>
      <View className="overflow-hidden rounded-xl border border-line">
        <ListRow icon="user" title={t.team.myName} subtitle={session?.profile?.fullName ?? ""} />
        <ListRow icon="play-circle" title={t.training.title} onPress={() => router.push("/team/training")} />
        <ListRow icon="heart" title={t.team.donations} onPress={() => router.push("/team/donations")} />
        <ListRow icon="message-circle" title={t.team.messages} onPress={() => router.push("/team/messages")} />
        <ListRow icon="globe" title={t.team.language} onPress={() => router.push("/team/language")} />
      </View>
    </Screen>
  );
}
