"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { wmw } from "@/data";
import type { WmwFacade } from "@/lib/wmw/facade";
import type { WmwSnapshot } from "@/lib/wmw/types";
import { getDefaultWmw } from "@/lib/wmw-default";

export type WmwLoadStatus = "loading" | "ready" | "error";

export type WmwDataContextValue = {
  status: WmwLoadStatus;
  /** Last-good Snapshot, or null when none has been created yet. */
  snapshot: WmwSnapshot | null;
  refreshing: boolean;
  /** Human message from the last failed Refresh; cleared on success. */
  refreshError: string | null;
  /** Set after a successful Refresh so the UI can confirm it. */
  refreshedAt: number | null;
  refresh: () => Promise<void>;
  /** Re-attempt the initial Snapshot load. */
  retry: () => void;
};

const WmwDataContext = createContext<WmwDataContextValue | null>(null);

export type WmwProviderProps = {
  children: React.ReactNode;
  /** Injectable facade for Vitest; defaults to the Amplify-backed client. */
  wmwClient?: WmwFacade;
};

/**
 * Loads the Snapshot once and shares it with the sidebar, Overview and Account
 * detail so navigating and filtering never re-read it (issue #326).
 */
export function WmwProvider({ children, wmwClient }: WmwProviderProps) {
  const copy = wmw.overview;
  const [defaultClient, setDefaultClient] = useState<WmwFacade | null>(null);
  const client = wmwClient ?? defaultClient;
  const [status, setStatus] = useState<WmwLoadStatus>("loading");
  const [snapshot, setSnapshot] = useState<WmwSnapshot | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [refreshedAt, setRefreshedAt] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const snapshotRef = useRef<WmwSnapshot | null>(null);

  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  useEffect(() => {
    if (wmwClient) return;
    let cancelled = false;
    void (async () => {
      try {
        const resolved = await getDefaultWmw();
        if (!cancelled) setDefaultClient(resolved);
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [wmwClient, attempt]);

  useEffect(() => {
    if (!client) return;
    let cancelled = false;
    void (async () => {
      try {
        const loaded = await client.getSnapshot();
        if (cancelled) return;
        setSnapshot(loaded);
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client, attempt]);

  const refresh = useCallback(async () => {
    if (!client || refreshing) return;
    setRefreshing(true);
    setRefreshError(null);
    try {
      const result = await client.refresh();
      setSnapshot(result.snapshot);
      setStatus("ready");
      setRefreshedAt(Date.now());
    } catch (error) {
      const failureMessage =
        error instanceof Error ? error.message : String(error);
      const missingTab = /missing values for tab/i.test(failureMessage);
      let hasLastGood = Boolean(snapshotRef.current);
      try {
        const lastGood = await client.getSnapshot();
        if (lastGood) {
          hasLastGood = true;
          setSnapshot(lastGood);
          setStatus("ready");
        }
      } catch {
        /* keep existing state */
      }
      if (missingTab) setRefreshError(copy.refreshErrorMissingTabLabel);
      else if (hasLastGood) setRefreshError(copy.refreshErrorLastGoodLabel);
      else setRefreshError(copy.refreshErrorEmptyLabel);
    } finally {
      setRefreshing(false);
    }
  }, [client, refreshing, copy]);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo<WmwDataContextValue>(
    () => ({
      status,
      snapshot,
      refreshing,
      refreshError,
      refreshedAt,
      refresh,
      retry,
    }),
    [status, snapshot, refreshing, refreshError, refreshedAt, refresh, retry],
  );

  return (
    <WmwDataContext.Provider value={value}>{children}</WmwDataContext.Provider>
  );
}

export function useOptionalWmwData(): WmwDataContextValue | null {
  return useContext(WmwDataContext);
}

export function useWmwData(): WmwDataContextValue {
  const value = useContext(WmwDataContext);
  if (!value) {
    throw new Error("useWmwData must be used inside a WmwProvider");
  }
  return value;
}

/**
 * Wrap a lab component so it works inside the layout provider (shared state)
 * and standalone (own provider, used by tests via `wmwClient`).
 */
export function withWmwData<P extends { wmwClient?: WmwFacade }>(
  Inner: React.ComponentType<Omit<P, "wmwClient">>,
): React.ComponentType<P> {
  function Wrapped(props: P) {
    const existing = useOptionalWmwData();
    const { wmwClient, ...rest } = props;
    if (existing && !wmwClient) {
      return <Inner {...(rest as Omit<P, "wmwClient">)} />;
    }
    return (
      <WmwProvider wmwClient={wmwClient}>
        <Inner {...(rest as Omit<P, "wmwClient">)} />
      </WmwProvider>
    );
  }
  Wrapped.displayName = `withWmwData(${Inner.displayName ?? Inner.name})`;
  return Wrapped;
}
