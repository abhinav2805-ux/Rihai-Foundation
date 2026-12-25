import { Feather } from "@expo/vector-icons";
import { Href, router } from "expo-router";
import { Pressable, View } from "react-native";

import { CaseCard } from "@/components/case-card";
import { Logo } from "@/components/logo";
import { VisitCard } from "@/components/visit-card";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { EmptyState, ErrorText, ListRow, ListState } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { useStartNewCase } from "@/context/new-case-start";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { useT } from "@/i18n";
import { listCases } from "@/services/cases";
import { getEarlyVisit } from "@/services/visits";
import { colors } from "@/theme/colors";
import { firstName } from "@/utils/format";

const RECENT_CASES = 2;

const HELP_LINKS = [
  { icon: "book-open", title: "legalAwareness", subtitle: "legalAwarenessBody", href: "/info/legal-awareness" },
  { icon: "check-circle", title: "howItWorks", subtitle: "howItWorksBody", href: "/info/how-it-works" },
  { icon: "mic", title: "helpSupport", subtitle: "helpSupportBody", href: "/info/help" },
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

async function loadEarlyVisit() {
  const visit = await getEarlyVisit();
  return visit ? [visit] : [];
}

/** CL-02 */
export default function Home() {
  const { session } = useSession();
  const t = useT();
  const profile = session?.profile;
  const startNewCase = useStartNewCase();
  const { items, isLoading, error, reload } = useRemoteList(listCases);
  const earlyVisit = useRemoteList(loadEarlyVisit);

  return (
    <Screen
      tabbed
      header={
        <View className="h-16 flex-row items-center justify-between border-b border-line px-5">
          <Logo size={48} />
          <View className="flex-row">
            <HeaderIcon icon="bell" label={t.family.updates} href="/updates" />
            <HeaderIcon icon="user" label={t.family.profile} href="/profile" />
          </View>
        </View>
      }
    >
      <AppText size="small" tone="muted" className="mt-5">
        {t.family.welcome}
      </AppText>
      <AppText size="display" tone="ink" accessibilityRole="header">
        {t.family.hello(firstName(profile?.fullName ?? ""))}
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
          {t.family.needHelp}
        </AppText>
        <AppText size="small" tone="inverseMuted" className="mt-2">
          {t.family.needHelpBody}
        </AppText>
        <Button
          label={t.family.submitCase}
          variant="inverse"
          trailingIcon="arrow-right"
          onPress={startNewCase}
          className="mt-4"
        />
      </View>

      {earlyVisit.items.map((visit) => (
        <View key={visit.id} className="mt-5">
          <VisitCard visit={visit} />
        </View>
      ))}
      {earlyVisit.error ? <ErrorText message={t.family.visitLoadFailed} /> : null}

      <View className="mb-2 mt-5 flex-row items-center justify-between">
        <AppText size="heading">{t.family.myCasesTitle}</AppText>
        <TextButton label={t.family.viewAll} tone="muted" onPress={() => router.navigate("/cases")} />
      </View>
      <ListState isLoading={isLoading} error={error} onRetry={reload}>
        {items.length === 0 ? (
          <EmptyState
            icon="folder"
            title={t.family.noCases}
            message={t.family.noCasesBody}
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
        {t.family.howCanWeHelp}
      </AppText>
      <View className="border-t border-line">
        {HELP_LINKS.map((link) => (
          <View key={link.title} className="-mx-4 border-b border-line">
            <ListRow
              icon={link.icon}
              title={t.family[link.title]}
              subtitle={t.family[link.subtitle]}
              onPress={() => router.push(link.href)}
            />
          </View>
        ))}
      </View>
    </Screen>
  );
}
