import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { authApi, getToken, setToken } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setTokenState] = useState(getToken());
  const [initializing, setInitializing] = useState(Boolean(getToken()));
  const { i18n } = useTranslation();

  const clearSession = useCallback(() => {
    setToken(null);
    setTokenState(null);
    setUser(null);
  }, []);

  // Load the current user when a token already exists.
  useEffect(() => {
    let active = true;
    if (!getToken()) {
      setInitializing(false);
      return undefined;
    }
    authApi
      .me()
      .then((response) => {
        if (!active) return;
        setUser(response.data);
        if (response.data?.preferred_language) {
          i18n.changeLanguage(response.data.preferred_language);
        }
      })
      .catch(() => {
        if (active) clearSession();
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => {
      active = false;
    };
  }, [clearSession, i18n]);

  // React to expired/invalid tokens signalled by the axios interceptor.
  useEffect(() => {
    const handler = () => clearSession();
    window.addEventListener("agri:unauthorized", handler);
    return () => window.removeEventListener("agri:unauthorized", handler);
  }, [clearSession]);

  const login = useCallback(
    async (credentials) => {
      const { data } = await authApi.login(credentials);
      setToken(data.access_token);
      setTokenState(data.access_token);
      setUser(data.user);
      if (data.user?.preferred_language) {
        i18n.changeLanguage(data.user.preferred_language);
      }
      return data.user;
    },
    [i18n]
  );

  const register = useCallback(
    async (payload) => {
      const { data } = await authApi.register(payload);
      setToken(data.access_token);
      setTokenState(data.access_token);
      setUser(data.user);
      if (data.user?.preferred_language) {
        i18n.changeLanguage(data.user.preferred_language);
      }
      return data.user;
    },
    [i18n]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
  }, []);

  const saveLanguage = useCallback(
    async (lang) => {
      i18n.changeLanguage(lang);
      if (token) {
        try {
          const { data } = await authApi.updatePreferences({ language: lang });
          setUser(data);
        } catch {
          // The UI language still changes even if the network call fails.
        }
      }
    },
    [i18n, token]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      initializing,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      updateUser,
      saveLanguage,
    }),
    [user, token, initializing, login, register, logout, updateUser, saveLanguage]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
