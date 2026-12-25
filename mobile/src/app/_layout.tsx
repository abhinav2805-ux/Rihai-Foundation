import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { SplashView } from "@/components/splash-view";
import { OnboardingProvider } from "@/context/onboarding";
import { SessionProvider, useSession } from "@/context/session";
import { colors } from "@/theme/colors";

import "../global.css";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <SessionProvider>
      <OnboardingProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </OnboardingProvider>
    </SessionProvider>
  );
}

function RootNavigator() {
  const { isLoading } = useSession();
  return isLoading ? <SplashView /> : <SessionStack />;
}

/** A screen group is only reachable when the session allows it. */
function SessionStack() {
  const { session } = useSession();
  // The one group this session may see; a closed group is replaced by it.
  const staff = session?.role === "staff";
  const member = !!session?.role && session.role !== "client" && !staff;
  const group = !session
    ? "(auth)"
    : staff
      ? "team"
      : member
        ? "(member)"
        : !session.profile
          ? "(register)"
          : !session.hasPin
            ? "(pin)"
            : "(app)";

  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.white } }}
    >
      <Stack.Protected guard={group === "(auth)"} redirectTo={group}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={group === "(register)"} redirectTo={group}>
        <Stack.Screen name="(register)" />
      </Stack.Protected>
      <Stack.Protected guard={group === "(pin)"} redirectTo={group}>
        <Stack.Screen name="(pin)" />
      </Stack.Protected>
      <Stack.Protected guard={group === "(member)"} redirectTo={group}>
        <Stack.Screen name="(member)" />
      </Stack.Protected>
      <Stack.Protected guard={group === "(app)"} redirectTo={group}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={group === "team"} redirectTo={group === "team" ? "/team/home" : group}>
        <Stack.Screen name="team" />
      </Stack.Protected>
      <Stack.Screen name="index" />
      <Stack.Screen name="info/[topic]" />
      <Stack.Screen name="terms-of-use" />
    </Stack>
  );
}
