import { useCallback, useEffect, useState } from "react";
import { Linking, View } from "react-native";

import { Button } from "@/components/ui/button";
import { EmptyState, ListState } from "@/components/ui/display";
import { COUNTRY_CODE } from "@/constants/auth";
import { errorText, useT } from "@/i18n";
import { getSupportContacts, type SupportContacts } from "@/services/support";

/** Call and WhatsApp buttons. Numbers come only from the server. */
export function HelpContacts() {
  const t = useT();
  const [contacts, setContacts] = useState<SupportContacts | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getSupportContacts()
      .then(setContacts)
      .catch((cause) => setError(errorText(t, cause) || t.family.helpLoadFailed))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const phone = contacts?.phone ?? null;
  const whatsapp = contacts?.whatsapp ?? null;

  return (
    <ListState isLoading={loading} error={error} onRetry={load}>
      {phone || whatsapp ? (
        <View className="gap-3">
          {phone ? (
            <Button
              label={t.family.helpCall}
              icon="phone"
              onPress={() => Linking.openURL(`tel:${COUNTRY_CODE}${phone}`)}
            />
          ) : null}
          {whatsapp ? (
            <Button
              label={t.family.helpWhatsapp}
              icon="message-circle"
              onPress={() => Linking.openURL(`https://wa.me/91${whatsapp}`)}
            />
          ) : null}
        </View>
      ) : (
        <EmptyState icon="clock" title={t.family.comingSoon} message={t.family.helpPending} />
      )}
    </ListState>
  );
}
