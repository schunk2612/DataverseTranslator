import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { ConnectResponse } from "../types/connection";

const SESSION_STORAGE_KEY = "d365-translation-session";

/** The active Dataverse connection, or null when not connected. */
export interface SessionState {
  sessionId: string;
  organizationName: string | null;
  userFullName: string | null;
  organizationUrl: string | null;
}

interface SessionContextValue {
  session: SessionState | null;
  setSession: (connectResponse: ConnectResponse) => void;
  clearSession: () => void;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

function readStoredSession(): SessionState | null {
  const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as SessionState;
  } catch {
    return null;
  }
}

/** Provides the active Dataverse connection (session id and organization info) to the component tree. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<SessionState | null>(readStoredSession);

  const setSession = useCallback((connectResponse: ConnectResponse) => {
    const next: SessionState = {
      sessionId: connectResponse.sessionId,
      organizationName: connectResponse.organizationName,
      userFullName: connectResponse.userFullName,
      organizationUrl: connectResponse.organizationUrl,
    };
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
    setSessionState(next);
  }, []);

  const clearSession = useCallback(() => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setSessionState(null);
  }, []);

  const value = useMemo(() => ({ session, setSession, clearSession }), [session, setSession, clearSession]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** Accesses the active Dataverse connection. Must be used within a {@link SessionProvider}. */
export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return context;
}
