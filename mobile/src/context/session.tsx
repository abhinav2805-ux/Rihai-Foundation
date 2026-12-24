import { createContext, ReactNode, useContext, useEffect, useState } from "react";

import { getAuthToken, setAuthToken, setUnauthorizedHandler } from "@/services/api";
import { endSession, getAccountState } from "@/services/auth";
import { clearDownloads } from "@/services/files";
import { secureStorage, storage } from "@/services/storage";
import type { Language, Session, UserProfile } from "@/types";

const SESSION_KEY = "rihai.session";
const LANGUAGE_KEY = "rihai.language";

type SessionContextValue = {
  isLoading: boolean;
  session: Session | null;
  language: Language;
  signIn: (session: Session) => Promise<void>;
  signOut: () => Promise<void>;
  setProfile: (profile: UserProfile) => Promise<void>;
  /** Changes the signed-in state (profile, PIN) without a new token. */
  updateSession: (patch: Partial<Omit<Session, "token">>) => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [language, setLanguageState] = useState<Language>("hi");

  async function save(next: Session) {
    // A sign-out may have happened while a request was on its way.
    if (getAuthToken() !== next.token) return;
    setSession(next);
    await secureStorage.set(SESSION_KEY, next);
  }

  useEffect(() => {
    async function restore() {
      const [saved, savedLanguage] = await Promise.all([
        secureStorage.get<Session>(SESSION_KEY),
        storage.get<Language>(LANGUAGE_KEY),
      ]);
      if (savedLanguage) setLanguageState(savedLanguage);
      if (!saved) {
        setIsLoading(false);
        return;
      }
      // Sessions saved before PINs existed have no `hasPin`; the refresh below fills it in.
      const restored = {
        ...saved,
        hasPin: saved.hasPin ?? true,
        role: saved.role ?? (saved.profile ? "client" : null),
        approval: saved.approval ?? null,
      };
      setAuthToken(restored.token);
      setSession(restored);
      setIsLoading(false);

      // Offline, the saved session stays. A 401 signs out through the unauthorized handler.
      try {
        const state = await getAccountState();
        await save({ ...restored, ...state });
      } catch {}
    }
    restore();
  }, []);

  async function signIn(next: Session) {
    setAuthToken(next.token);
    await save(next);
  }

  function forget() {
    clearDownloads();
    setAuthToken(null);
    setSession(null);
    return secureStorage.remove(SESSION_KEY);
  }

  async function signOut() {
    // Sent before the token is dropped. Signing out must work even without a connection.
    endSession().catch(() => {});
    await forget();
  }

  async function updateSession(patch: Partial<Omit<Session, "token">>) {
    if (session) await save({ ...session, ...patch });
  }

  async function setProfile(profile: UserProfile) {
    await updateSession({ profile });
  }

  async function setLanguage(next: Language) {
    setLanguageState(next);
    await storage.set(LANGUAGE_KEY, next);
  }

  useEffect(() => {
    setUnauthorizedHandler(() => {
      forget();
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  return (
    <SessionContext.Provider
      value={{
        isLoading,
        session,
        language,
        signIn,
        signOut,
        setProfile,
        updateSession,
        setLanguage,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}
