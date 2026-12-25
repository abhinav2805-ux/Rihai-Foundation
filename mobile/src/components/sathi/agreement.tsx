import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { CheckboxRow } from "@/components/ui/selection";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { acceptSathiAgreement } from "@/services/member";

/** For a Seva Sathi whose account came over without the agreement. */
export function SathiAgreement({ onAgreed }: { onAgreed: () => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function send() {
    run(async () => {
      setError(null);
      try {
        await acceptSathiAgreement();
        onAgreed();
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View className="rounded-xl border-2 border-ink p-4">
      <AppText weight="semibold">{t.sathiHome.agreeTitle}</AppText>
      <AppText size="small" tone="secondary" className="mb-2 mt-1">
        {t.sathiHome.agreeWhy}
      </AppText>
      <CheckboxRow checked={agree} onToggle={() => setAgree(!agree)} label={t.sathi.agree} />
      <TextButton label={t.sathi.readTerms} underline onPress={() => router.push("/terms-of-use")} className="self-start" />
      <TextButton label={t.privacy.readPolicy} underline onPress={() => router.push("/info/privacy-policy")} className="mb-2 self-start" />
      <ErrorText message={error} />
      <Button label={t.sathiHome.agreeSend} disabled={!agree} loading={busy} onPress={send} />
    </View>
  );
}
