import { router } from "expo-router";
import { View } from "react-native";

import { ListRow } from "@/components/ui/display";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";

/** Opens the training from the member's home. Advocates have no training. */
export function TrainingLink() {
  const t = useT();
  const { session } = useSession();
  if (session?.role !== "volunteer" && session?.role !== "trainee") return null;
  if (session.approval === "rejected") return null;
  return (
    <View className="my-2 overflow-hidden rounded-xl border border-line">
      <ListRow
        icon="play-circle"
        title={t.training.title}
        subtitle={session.role === "volunteer" ? t.training.rowSathi : t.training.rowIntern}
        onPress={() => router.push("/training")}
      />
    </View>
  );
}
