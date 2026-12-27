import { useState } from "react";
import { Alert, Platform, View } from "react-native";

import { TextButton } from "@/components/ui/button";
import { ErrorText, Notice } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { requestAccountDeletion } from "@/services/account";

export function DeleteAccount() {
  const t = useT();
  const { run, busy } = useSubmit();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function send() {
    run(async () => {
      setError(null);
      try {
        await requestAccountDeletion();
        setSent(true);
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  function confirm() {
    const { title, message, cancel, confirm: yes } = t.deleteAccount;
    if (Platform.OS === "web") {
      if (window.confirm(`${title} ${message}`)) send();
      return;
    }
    Alert.alert(title, message, [
      { text: cancel, style: "cancel" },
      { text: yes, style: "destructive", onPress: send },
    ]);
  }

  return (
    <View className="mt-4">
      {sent ? (
        <Notice icon="check-circle" text={t.deleteAccount.sent} boxed />
      ) : (
        <TextButton label={t.deleteAccount.button} icon="trash-2" onPress={busy ? () => {} : confirm} />
      )}
      <ErrorText message={error} />
    </View>
  );
}
