import { createContext, ReactNode, useContext, useState } from "react";

export type VisitDraft = {
  lat: number;
  lng: number;
  accuracy?: number;
  house: string;
  area: string;
  landmark: string;
  pinCode: string;
  slotStart?: string;
};

type VisitAsk = {
  caseRef: string;
  state: string;
  district: string;
  visit: VisitDraft | null;
};

type VisitAskValue = {
  ask: VisitAsk | null;
  start: (caseRef: string, state: string, district: string) => void;
  setVisit: (visit: VisitDraft) => void;
  clear: () => void;
};

const VisitAskContext = createContext<VisitAskValue | null>(null);

/** Holds a visit request for an existing matter. It is never written into the new-case draft. */
export function VisitAskProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<VisitAsk | null>(null);
  return (
    <VisitAskContext.Provider
      value={{
        ask,
        start: (caseRef, state, district) => setAsk({ caseRef, state, district, visit: null }),
        setVisit: (visit) => setAsk((current) => (current ? { ...current, visit } : current)),
        clear: () => setAsk(null),
      }}
    >
      {children}
    </VisitAskContext.Provider>
  );
}

export function useVisitAsk() {
  const value = useContext(VisitAskContext);
  if (!value) throw new Error("useVisitAsk must be used inside VisitAskProvider");
  return value;
}
