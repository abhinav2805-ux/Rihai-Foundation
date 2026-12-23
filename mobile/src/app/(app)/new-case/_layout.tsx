import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { useCaseDraft } from "@/context/case-draft";
import { colors } from "@/theme/colors";

export default function NewCaseLayout() {
  const { isLoading } = useCaseDraft();

  // Forms read the saved draft once, so wait for it.
  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
