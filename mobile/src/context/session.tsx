import { createContext, ReactNode, useContext, useEffect, useState } from "react";

import { setAuthToken, setUnauthorizedHandler } from "@/services/api";
import { endSession } from "@/services/auth";
import { clearDownloads } from "@/services/files";
import { storage } from "@/services/storage";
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
  setLanguage: (language: Language) => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [language, setLanguageState] = useState<Language>("hi");

  useEffect(() => {
    async function restore() {
      const [savedSession, savedLanguage] = await Promise.all([
        storage.get<Session>(SESSION_KEY),
        storage.get<Language>(LANGUAGE_KEY),
      ]);
      setAuthToken(savedSession?.token ?? null);
      setSession(savedSession);
      if (savedLanguage) setLanguageState(savedLanguage);
      setIsLoading(false);
    }
    restore();
  }, []);

  async function signIn(next: Session) {
    setAuthToken(next.token);
    setSession(next);
    await storage.set(SESSION_KEY, next);
  }

  async function signOut() {
    // Sent before the token is dropped. Signing out must work even without a connection.
    endSession().catch(() => {});
    clearDownloads();
    setAuthToken(null);
    setSession(null);
    await storage.remove(SESSION_KEY);
  }

  async function setProfile(profile: UserProfile) {
    if (!session) return;
    await signIn({ ...session, profile });
  }

  async function setLanguage(next: Language) {
    setLanguageState(next);
    await storage.set(LANGUAGE_KEY, next);
  }

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearDownloads();
      setAuthToken(null);
      setSession(null);
      storage.remove(SESSION_KEY);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  return (
    <SessionContext.Provider
      value={{ isLoading, session, language, signIn, signOut, setProfile, setLanguage }}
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
