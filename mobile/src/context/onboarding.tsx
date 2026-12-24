import { createContext, ReactNode, useContext, useState } from "react";

import { DEFAULT_RESEND_SECONDS } from "@/constants/auth";
import { useSession } from "@/context/session";
import type { AdvocateDetails, Consent, InternDetails, Role, SathiDetails, UserProfile } from "@/types";

type OnboardingData = {
  role: Role;
  phone: string;
  /** From the server's answer to the last code request. */
  resendAfterSeconds: number;
  consent: Consent;
  /** Filled on the details screen and sent with the PIN at the end of registration. */
  details: UserProfile | null;
  intern: InternDetails | null;
  advocate: AdvocateDetails | null;
  sathi: SathiDetails | null;
};

type OnboardingContextValue = OnboardingData & {
  update: (patch: Partial<OnboardingData>) => void;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

const initial: OnboardingData = {
  role: "client",
  phone: "",
  resendAfterSeconds: DEFAULT_RESEND_SECONDS,
  consent: { termsVersion: "", privacyAccepted: false, whatsappUpdates: false },
  details: null,
  intern: null,
  advocate: null,
  sathi: null,
};

/** Holds what the user chooses between the welcome screen and registration. Never holds a PIN or code. */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(initial);
  const signedIn = !!useSession().session;
  const [wasSignedIn, setWasSignedIn] = useState(signedIn);

  // Signing out forgets the number and consent, so the next person starts clean.
  if (wasSignedIn !== signedIn) {
    setWasSignedIn(signedIn);
    if (!signedIn) setData(initial);
  }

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
