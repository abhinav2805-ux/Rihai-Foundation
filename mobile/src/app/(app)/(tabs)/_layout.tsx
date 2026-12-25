import { Tabs } from "expo-router";

import { TabBar } from "@/components/tab-bar";
import { useStartNewCase } from "@/context/new-case-start";

/** The screen this group opens on. */
export const unstable_settings = { anchor: "home" };

export default function TabsLayout() {
  const startNewCase = useStartNewCase();
  return (
    <Tabs
      // Android back from any tab returns to Home.
      backBehavior="initialRoute"
      tabBar={(props) => (
        <TabBar state={props.state} navigateToTab={props.navigateToTab} onNewCase={startNewCase} />
      )}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="cases" />
      <Tabs.Screen name="new" />
      <Tabs.Screen name="updates" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
