"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

interface OrganizerBadgeContextValue {
  authenticated: boolean;
  pendingCount: number;
  refreshSummary: () => Promise<void>;
}

const OrganizerBadgeContext =
  createContext<OrganizerBadgeContextValue | null>(null);

/**
 * Lightweight, zero-PII provider tracking ONLY authenticated organizer badge count.
 * Avoids bundling any operational or PII records into public client JS.
 */
export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const refreshSummary = useCallback(async () => {
    try {
      const res = await fetch("/api/organizer/summary", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        authenticated: boolean;
        pendingCount: number;
      };
      setAuthenticated(Boolean(data.authenticated));
      setPendingCount(Number(data.pendingCount ?? 0));
    } catch {
      // Keep quiet on transient network errors
    }
  }, []);

  useEffect(() => {
    void refreshSummary();
  }, [refreshSummary]);

  const value = useMemo(
    () => ({ authenticated, pendingCount, refreshSummary }),
    [authenticated, pendingCount, refreshSummary]
  );

  return (
    <OrganizerBadgeContext.Provider value={value}>
      {children}
    </OrganizerBadgeContext.Provider>
  );
}

export function useOrganizerSummary() {
  const ctx = useContext(OrganizerBadgeContext);
  if (!ctx) {
    throw new Error(
      "useOrganizerSummary must be used within a PlatformProvider"
    );
  }
  return ctx;
}
