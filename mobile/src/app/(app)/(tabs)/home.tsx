import { Feather } from "@expo/vector-icons";
import { Href, router } from "expo-router";
import { Pressable, View } from "react-native";

import { CaseCard } from "@/components/case-card";
import { Logo } from "@/components/logo";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { EmptyState, ListRow, ListState } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { listCases } from "@/services/cases";
import { colors } from "@/theme/colors";
import { firstName } from "@/utils/format";

const RECENT_CASES = 2;

const HELP_LINKS = [
  {
    icon: "book-open",
    title: "Legal awareness",
    subtitle: "Understand your legal rights",
    href: "/info/legal-awareness",
  },
  {
    icon: "check-circle",
    title: "How it works",
    subtitle: "Understand the assistance process",
    href: "/info/how-it-works",
  },
  {
    icon: "mic",
    title: "Help & Support",
    subtitle: "Connect with our support team",
    href: "/info/help",
  },
] as const satisfies readonly { href: Href; [key: string]: unknown }[];

function HeaderIcon({ icon, label, href }: { icon: "bell" | "user"; label: string; href: Href }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.navigate(href)}
      className="h-11 w-11 items-center justify-center active:opacity-60"
    >
      <Feather name={icon} size={23} color={colors.ink} />
    </Pressable>
  );
}

/** CL-02 */
export default function Home() {
  const { session } = useSession();
  const profile = session?.profile;
  const { items, isLoading, error, reload } = useRemoteList(listCases);

  return (
    <Screen
      tabbed
      header={
        <View className="h-16 flex-row items-center justify-between border-b border-line px-5">
          <Logo size={48} />
          <View className="flex-row">
            <HeaderIcon icon="bell" label="Updates" href="/updates" />
            <HeaderIcon icon="user" label="Profile" href="/profile" />
          </View>
        </View>
      }
    >
      <AppText size="small" tone="muted" className="mt-5">
        Welcome to Rihai Foundation
      </AppText>
      <AppText size="display" tone="ink" accessibilityRole="header">
        Hello, {firstName(profile?.fullName ?? "")}.
      </AppText>
      <View className="mt-2 flex-row items-center">
        <Feather name="map-pin" size={15} color={colors.secondary} />
        <AppText size="small" tone="secondary" className="ml-2">
          {profile?.district}, {profile?.state}
        </AppText>
      </View>

      <View className="mt-5 rounded-xl bg-ink p-5">
        <Feather name="heart" size={24} color={colors.white} />
        <AppText size="heading" tone="inverse" className="mt-4">
          Need legal assistance?
        </AppText>
        <AppText size="small" tone="inverseMuted" className="mt-2">
          Tell us about your situation. Our team will review your request and guide you on the next
          steps.
        </AppText>
        <Button
          label="Submit a case"
          variant="inverse"
          trailingIcon="arrow-right"
          onPress={() => router.push("/new-case")}
          className="mt-4"
        />
      </View>

      <View className="mb-2 mt-5 flex-row items-center justify-between">
        <AppText size="heading">My cases</AppText>
        <TextButton label="View all" tone="muted" onPress={() => router.navigate("/cases")} />
      </View>
      <ListState isLoading={isLoading} error={error} onRetry={reload}>
        {items.length === 0 ? (
          <EmptyState
            icon="folder"
            title="No cases submitted yet"
            message="Your submitted cases and their progress will appear here."
          />
        ) : (
          <View className="gap-3">
            {items.slice(0, RECENT_CASES).map((item) => (
              <CaseCard key={item.id} item={item} />
            ))}
          </View>
        )}
      </ListState>

      <AppText size="heading" className="mb-3 mt-6">
        How can we help?
      </AppText>
      <View className="border-t border-line">
        {HELP_LINKS.map((link) => (
          <View key={link.title} className="-mx-4 border-b border-line">
            <ListRow
              icon={link.icon}
              title={link.title}
              subtitle={link.subtitle}
              onPress={() => router.push(link.href)}
            />
          </View>
        ))}
      </View>
    </Screen>
  );
}
