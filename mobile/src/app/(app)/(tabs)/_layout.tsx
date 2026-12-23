import { Tabs } from "expo-router";

import { TabBar } from "@/components/tab-bar";

/** The screen this group opens on. */
export const unstable_settings = { anchor: "home" };

export default function TabsLayout() {
  return (
    <Tabs
      // Android back from any tab returns to Home.
      backBehavior="initialRoute"
      tabBar={(props) => <TabBar state={props.state} navigateToTab={props.navigateToTab} />}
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
