import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { landsApi } from "../services/api";
import { useAuth } from "./AuthContext";

const ACTIVE_KEY = "agri_active_land";
const LandContext = createContext(null);

export function LandProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [lands, setLands] = useState([]);
  const [activeLandId, setActiveLandIdState] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(ACTIVE_KEY));
      return Number.isFinite(saved) && saved > 0 ? saved : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const setActiveLandId = useCallback((id) => {
    setActiveLandIdState(id);
    try {
      if (id) localStorage.setItem(ACTIVE_KEY, String(id));
      else localStorage.removeItem(ACTIVE_KEY);
    } catch {
      // Ignore storage failures.
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setLands([]);
      setLoading(false);
      return [];
    }
    setLoading(true);
    setError(null);
    try {
      const { data } = await landsApi.list();
      setLands(data);
      setActiveLandIdState((current) => {
        const next =
          current && data.some((land) => land.id === current)
            ? current
            : data.length
              ? data[0].id
              : null;
        try {
          if (next) localStorage.setItem(ACTIVE_KEY, String(next));
          else localStorage.removeItem(ACTIVE_KEY);
        } catch {
          // Ignore storage failures.
        }
        return next;
      });
      return data;
    } catch (err) {
      setError(err);
      return [];
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const activeLand = useMemo(
    () => lands.find((land) => land.id === activeLandId) || null,
    [lands, activeLandId]
  );

  const value = useMemo(
    () => ({
      lands,
      activeLand,
      activeLandId,
      setActiveLandId,
      loading,
      error,
      refresh,
    }),
    [lands, activeLand, activeLandId, setActiveLandId, loading, error, refresh]
  );

  return <LandContext.Provider value={value}>{children}</LandContext.Provider>;
}

export function useLands() {
  const context = useContext(LandContext);
  if (!context) {
    throw new Error("useLands must be used inside LandProvider");
  }
  return context;
}
