import { createContext, ReactNode, useContext, useEffect, useState } from "react";

import { useSession } from "@/context/session";
import { clearDraftFiles } from "@/services/files";
import { storage } from "@/services/storage";
import type { CaseDraft } from "@/types";

const emptyDraft: CaseDraft = {
  beneficiaryKind: null,
  applicant: null,
  beneficiary: null,
  incident: null,
  documents: [],
  visit: null,
  visitCaseRef: null,
  visitPlace: null,
};

type CaseDraftContextValue = {
  isLoading: boolean;
  draft: CaseDraft;
  update: (patch: Partial<CaseDraft>) => CaseDraft;
  save: (draft?: CaseDraft) => Promise<void>;
  clear: () => Promise<void>;
};

const CaseDraftContext = createContext<CaseDraftContextValue | null>(null);

export function CaseDraftProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  // One draft per account, so a shared phone never shows another person's case.
  const draftKey = `rihai.caseDraft.${session?.phone}`;
  const [isLoading, setIsLoading] = useState(true);
  const [draft, setDraft] = useState(emptyDraft);

  useEffect(() => {
    storage.get<CaseDraft>(draftKey).then((saved) => {
      if (saved) setDraft({ ...emptyDraft, ...saved });
      setIsLoading(false);
    });
  }, [draftKey]);

  function update(patch: Partial<CaseDraft>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    return next;
  }

  async function save(value: CaseDraft = draft) {
    await storage.set(draftKey, value);
  }

  async function clear() {
    setDraft(emptyDraft);
    clearDraftFiles();
    await storage.remove(draftKey);
  }

  return (
    <CaseDraftContext.Provider value={{ isLoading, draft, update, save, clear }}>
      {children}
    </CaseDraftContext.Provider>
  );
}

export function useCaseDraft() {
  const value = useContext(CaseDraftContext);
  if (!value) throw new Error("useCaseDraft must be used inside CaseDraftProvider");
  return value;
}
