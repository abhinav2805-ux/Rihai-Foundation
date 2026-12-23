import { createContext, ReactNode, useContext, useEffect, useState } from "react";

import { useSession } from "@/context/session";
import type { Consent, Role } from "@/types";

type OnboardingData = {
  role: Role;
  phone: string;
  consent: Consent;
};

type OnboardingContextValue = OnboardingData & {
  update: (patch: Partial<OnboardingData>) => void;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

const initial: OnboardingData = {
  role: "client",
  phone: "",
  consent: { termsVersion: "", privacyAccepted: false, whatsappUpdates: false },
};

/** Holds what the user chooses between the welcome screen and registration. */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(initial);
  const signedIn = !!useSession().session;

  // Signing out forgets the number and consent, so the next person starts clean.
  useEffect(() => {
    if (!signedIn) setData(initial);
  }, [signedIn]);

  function update(patch: Partial<OnboardingData>) {
    setData((current) => ({ ...current, ...patch }));
  }

  return (
    <OnboardingContext.Provider value={{ ...data, update }}>{children}</OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const value = useContext(OnboardingContext);
  if (!value) throw new Error("useOnboarding must be used inside OnboardingProvider");
  return value;
}
