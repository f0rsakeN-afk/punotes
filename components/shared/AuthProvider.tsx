"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  normalizeStudyPreference,
  type StudyPreference,
} from "@/lib/academicOptions";

export interface SessionUser {
  displayName: string | null;
  profileImageUrl: string | null;
  isAdmin: boolean;
  preferences: StudyPreference | null;
}

interface AuthState {
  /** `undefined` while the session request is in flight, `null` when signed out. */
  user: SessionUser | null | undefined;
  isLoading: boolean;
  signOut: () => void;
  /** Keep client session state in sync after a server-backed preference save. */
  updatePreferences: (preferences: StudyPreference | null) => void;
}

type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout: number }
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

const AuthContext = createContext<AuthState>({
  user: undefined,
  isLoading: true,
  signOut: () => {},
  updatePreferences: () => {},
});

function normalizeSessionUser(value: unknown): SessionUser | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const rawPreferences =
    record.preferences && typeof record.preferences === "object"
      ? (record.preferences as Record<string, unknown>)
      : null;

  return {
    displayName:
      typeof record.displayName === "string" ? record.displayName : null,
    profileImageUrl:
      typeof record.profileImageUrl === "string"
        ? record.profileImageUrl
        : null,
    isAdmin: record.isAdmin === true,
    preferences: rawPreferences
      ? normalizeStudyPreference(
          rawPreferences.branch,
          rawPreferences.semester
        )
      : null,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    let started = false;
    const controller = new AbortController();
    let idleId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const win = window as IdleWindow;

    const loadSession = () => {
      if (started) return;
      started = true;

      fetch("/api/me", {
        credentials: "same-origin",
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : { user: null }))
        .then((data: { user?: unknown }) => {
          if (!cancelled) setUser(normalizeSessionUser(data.user));
        })
        .catch(() => {
          if (!cancelled) setUser(null);
        });
    };

    // Auth state is non-critical for first paint; avoid competing with
    // hydration/LCP work and fetch once the main thread is idle.
    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(loadSession, { timeout: 1500 });
    } else {
      timeoutId = setTimeout(loadSession, 800);
    }

    return () => {
      cancelled = true;
      controller.abort();
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) clearTimeout(timeoutId);
    };
  }, []);

  const signOut = useCallback(() => {
    // Full document navigation is required so Stack Auth can clear the
    // server-side session and the app remounts in a signed-out state.
    window.location.replace("/handler/sign-out");
  }, []);

  const updatePreferences = useCallback(
    (preferences: StudyPreference | null) => {
      setUser((current) => {
        if (!current) return current;
        return {
          ...current,
          preferences: preferences
            ? normalizeStudyPreference(preferences.branch, preferences.semester)
            : null,
        };
      });
    },
    []
  );

  const value = useMemo<AuthState>(
    () => ({
      user,
      isLoading: user === undefined,
      signOut,
      updatePreferences,
    }),
    [user, signOut, updatePreferences]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

/** Convenience hook for gates that only need the user or null. */
export function useAuthUser() {
  const { user } = useContext(AuthContext);
  return user ?? null;
}
