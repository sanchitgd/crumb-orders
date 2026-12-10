"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { postJson } from "./api";
import { parseSession, readSessionRaw, saveSession, subscribeToSession } from "./session";
import type { Session } from "./types";

interface Auth {
  /** False during server rendering and the first client render. */
  ready: boolean;
  session: Session | null;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<Session>;
  signOut: () => void;
}

const AuthContext = createContext<Auth | null>(null);

const noSubscribe = () => () => {};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  const raw = useSyncExternalStore(subscribeToSession, readSessionRaw, () => null);
  const session = useMemo(() => parseSession(raw), [raw]);

  const signIn = useCallback(async (email: string, password: string) => {
    const s = await postJson<Session>("/auth/login", { email: email.trim(), password });
    saveSession(s);
    return s;
  }, []);
  const signOut = useCallback(() => saveSession(null), []);

  const value = useMemo<Auth>(
    () => ({ ready, session, isAdmin: !!session?.user.roles.includes("ADMIN"), signIn, signOut }),
    [ready, session, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside <AuthProvider>");
  return auth;
}
