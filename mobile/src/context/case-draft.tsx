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
    storage.get<CaseDraft & Record<string, unknown>>(draftKey).then((saved) => {
      if (saved) {
        // Older versions kept a visit in the draft. A visit is now asked for before the form.
        const { visit: _visit, visitCaseRef: _visitCaseRef, visitPlace: _visitPlace, ...rest } = saved;
        setDraft({ ...emptyDraft, ...rest });
      }
      setIsLoading(false);
    });
  }, [draftKey]);

  function update(patch: Partial<CaseDraft>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    return next;
  }

  async function save(value: CaseDraft = draft) {
    // A browser File cannot be saved as text. Keep it in memory only.
    const documents = value.documents?.map(({ file: _file, ...rest }) => rest);
    await storage.set(draftKey, { ...value, documents });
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
