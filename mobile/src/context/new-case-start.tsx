import { router } from "expo-router";
import { createContext, ReactNode, useContext, useState } from "react";

import { VisitOffer } from "@/components/visit-offer";
import { useSession } from "@/context/session";
import { useVisitAsk } from "@/context/visit-ask";
import { errorText, useT } from "@/i18n";
import { getEarlyVisit } from "@/services/visits";

const NewCaseStartContext = createContext<(() => void) | null>(null);

/** Every "register a matter" button starts here: first the choice of a home visit, then the visit or the form. */
export function NewCaseStartProvider({ children }: { children: ReactNode }) {
  const t = useT();
  const { session } = useSession();
  const { start } = useVisitAsk();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function askForVisit() {
    setBusy(true);
    setError(null);
    try {
      const visit = await getEarlyVisit();
      setOpen(false);
      if (visit && !visit.askAgain) {
        // One visit at a time. Show the one already asked for.
        router.push({ pathname: "/visit/[id]", params: { id: visit.id } });
      } else {
        start(null, session?.profile?.state ?? "", session?.profile?.district ?? "");
        router.push("/visit/address");
      }
    } catch (cause) {
      setError(errorText(t, cause));
    }
    setBusy(false);
  }

  return (
    <NewCaseStartContext.Provider
      value={() => {
        setError(null);
        setOpen(true);
      }}
    >
      {children}
      <VisitOffer
        open={open}
        busy={busy}
        error={error}
        onClose={() => setOpen(false)}
        onYes={() => void askForVisit()}
        onNo={() => {
          setOpen(false);
          router.push("/new-case");
        }}
      />
    </NewCaseStartContext.Provider>
  );
}

export function useStartNewCase() {
  const value = useContext(NewCaseStartContext);
  if (!value) throw new Error("useStartNewCase must be used inside NewCaseStartProvider");
  return value;
}
