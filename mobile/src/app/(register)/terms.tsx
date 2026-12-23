import { router } from "expo-router";
import { useState } from "react";

import { TermsBody } from "@/components/terms-body";
import { Button, TextButton } from "@/components/ui/button";
import { BackHeader, Screen } from "@/components/ui/screen";
import { CheckboxRow } from "@/components/ui/selection";
import { TERMS_VERSION } from "@/constants/legal";
import { useOnboarding } from "@/context/onboarding";
import { useSession } from "@/context/session";

/** COM-07 */
export default function Terms() {
  const { consent, update } = useOnboarding();
  const { signOut } = useSession();
  const [agreed, setAgreed] = useState(consent.termsVersion === TERMS_VERSION);

  function accept() {
    update({ consent: { ...consent, termsVersion: TERMS_VERSION } });
    router.push("/privacy");
  }

  return (
    <Screen
      // Going back from here means leaving the signed-in, unregistered state.
      header={<BackHeader onBack={signOut} />}
      footer={
        <>
          <CheckboxRow
            checked={agreed}
            onToggle={() => setAgreed(!agreed)}
            label="I have read and agree to the Terms & Conditions."
          />
          <Button
            label="Accept & Continue"
            trailingIcon="arrow-right"
            disabled={!agreed}
            onPress={accept}
            className="mt-2"
          />
          <TextButton label="Decline & Exit" underline tone="muted" onPress={signOut} />
        </>
      }
    >
      <TermsBody subtitle="Please review our terms before continuing with your registration." />
    </Screen>
  );
}
