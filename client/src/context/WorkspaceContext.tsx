import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../api";
import type { BusinessProfile, WorkspaceData } from "../types";

const STORAGE_KEY = "marketmate_active_business_id";

interface WorkspaceContextValue {
  businesses: BusinessProfile[];
  activeBusinessId: string | null;
  workspace: WorkspaceData | null;
  loading: boolean;
  error: string | null;
  selectBusiness: (id: string) => void;
  refreshWorkspace: () => Promise<void>;
  refreshAll: (selectId?: string) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(() => {
    return localStorage.getItem(STORAGE_KEY);
  });
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getWorkspace(id);
      setWorkspace(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load business workspace");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAll = useCallback(
    async (selectId?: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.listBusinesses();
        setBusinesses(res.businesses);
        const targetId =
          selectId ??
          (activeBusinessId && res.businesses.some((b) => b.id === activeBusinessId)
            ? activeBusinessId
            : res.businesses[0]?.id ?? null);

        setActiveBusinessId(targetId);
        if (targetId) {
          localStorage.setItem(STORAGE_KEY, targetId);
          const ws = await api.getWorkspace(targetId);
          setWorkspace(ws);
        } else {
          setWorkspace(null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to connect to MarketMate API");
      } finally {
        setLoading(false);
      }
    },
    [activeBusinessId]
  );

  useEffect(() => {
    void refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectBusiness = useCallback(
    (id: string) => {
      setActiveBusinessId(id);
      localStorage.setItem(STORAGE_KEY, id);
      void loadWorkspace(id);
    },
    [loadWorkspace]
  );

  const refreshWorkspace = useCallback(async () => {
    if (activeBusinessId) {
      await loadWorkspace(activeBusinessId);
    }
  }, [activeBusinessId, loadWorkspace]);

  return (
    <WorkspaceContext.Provider
      value={{
        businesses,
        activeBusinessId,
        workspace,
        loading,
        error,
        selectBusiness,
        refreshWorkspace,
        refreshAll,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within WorkspaceProvider");
  }
  return ctx;
}
