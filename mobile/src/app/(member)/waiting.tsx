import { Button } from "@/components/ui/button";
import { PageIntro } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";

/** Shown until the team approves an advocate, Seva Sathi or intern. */
export default function Waiting() {
  const t = useT();
  const { session, signOut } = useSession();
  const rejected = session?.approval === "rejected";

  return (
    <Screen
      footer={<Button label={t.common.signOut} onPress={signOut} />}
    >
      <PageIntro title={t.waiting.title} subtitle={rejected ? t.waiting.rejected : t.waiting.subtitle} />
    </Screen>
  );
}
