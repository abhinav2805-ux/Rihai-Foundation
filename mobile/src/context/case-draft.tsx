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
    storage.get<CaseDraft & { visitCaseRef?: string | null; visitPlace?: unknown }>(draftKey).then((saved) => {
      if (!saved) {
        setIsLoading(false);
        return;
      }
      // Old phones may still hold a visit meant for another matter. Drop it and keep the rest of the draft.
      const leftover = "visitCaseRef" in saved || "visitPlace" in saved;
      const next = { ...emptyDraft, ...saved, visit: leftover ? null : (saved.visit ?? null) };
      delete (next as { visitCaseRef?: unknown }).visitCaseRef;
      delete (next as { visitPlace?: unknown }).visitPlace;
      setDraft(next);
      if (leftover) void storage.set(draftKey, next);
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
