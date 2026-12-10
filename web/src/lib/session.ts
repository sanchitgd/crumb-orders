import type { Session } from "./types";

// The signed-in session lives in localStorage. Components read it through
// useSyncExternalStore (see auth.tsx), so they all update together.

const KEY = "crumb.session";
const EVENT = "crumb-session";

export function readSessionRaw(): string | null {
  return window.localStorage.getItem(KEY);
}

export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as Session;
    return new Date(session.expiresAt).getTime() > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session | null) {
  if (session) window.localStorage.setItem(KEY, JSON.stringify(session));
  else window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeToSession(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function currentToken(): string | null {
  return parseSession(readSessionRaw())?.token ?? null;
}
