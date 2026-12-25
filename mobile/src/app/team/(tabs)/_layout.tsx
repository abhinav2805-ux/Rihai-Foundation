import { Tabs } from "expo-router";

import { TabBar } from "@/components/tab-bar";
import { useT } from "@/i18n";

export const unstable_settings = { anchor: "home" };

export default function TeamTabsLayout() {
  const t = useT();
  return (
    <Tabs
      backBehavior="initialRoute"
      tabBar={(props) => (
        <TabBar
          state={props.state}
          navigateToTab={props.navigateToTab}
          items={{
            home: { label: t.team.tabHome, icon: "home" },
            cases: { label: t.team.tabCases, icon: "folder" },
            members: { label: t.team.tabMembers, icon: "users" },
            enquiries: { label: t.team.tabEnquiries, icon: "inbox" },
            more: { label: t.team.tabMore, icon: "more-horizontal" },
          }}
        />
      )}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="cases" />
      <Tabs.Screen name="members" />
      <Tabs.Screen name="enquiries" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
