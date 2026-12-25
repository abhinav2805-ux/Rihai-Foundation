import { Button } from "@/components/ui/button";
import { PageIntro } from "@/components/ui/display";
import { Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";

/** Staff landing until the team home tabs are built. */
export default function TeamHome() {
  const t = useT();
  const { signOut } = useSession();

  return (
    <Screen footer={<Button label={t.common.signOut} onPress={() => signOut()} />}>
      <PageIntro title={t.team.homeTitle} subtitle={t.team.signedIn} />
    </Screen>
  );
}
