import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, clearToken, getToken, setToken } from "./api";
import type { Organization } from "./types";

type SignupPayload = {
  organizationName: string;
  email: string;
  phone: string;
  password: string;
  description?: string;
  logoUrl?: string | null;
};

type AuthValue = {
  organization: Organization | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (payload: SignupPayload) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
  setOrganization: (organization: Organization) => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [organization, setOrganizationState] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setOrganizationState(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api<{ organization: Organization }>("/api/auth/me");
      setOrganizationState(data.organization);
    } catch {
      clearToken();
      setOrganizationState(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api<{ token: string; organization: Organization }>("/api/auth/login", {
      method: "POST",
      body: { email, password },
      auth: "none",
    });
    setToken(data.token);
    setOrganizationState(data.organization);
  }, []);

  const signup = useCallback(async (payload: SignupPayload) => {
    const data = await api<{ token: string; organization: Organization }>("/api/auth/signup", {
      method: "POST",
      body: payload,
      auth: "none",
    });
    setToken(data.token);
    setOrganizationState(data.organization);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setOrganizationState(null);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      organization,
      loading,
      login,
      signup,
      logout,
      refresh,
      setOrganization: setOrganizationState,
    }),
    [organization, loading, login, signup, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
