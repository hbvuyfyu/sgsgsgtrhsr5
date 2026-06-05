import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { setAuthTokenGetter, getMe, login, register, logout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export interface AuthUser {
  id: number;
  phone: string;
  name: string;
  role: "super_admin" | "admin" | "user";
  banned: boolean;
  walletBalance: number;
  createdAt: string;
  updatedAt?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  loginUser: (phone: string, password: string) => Promise<void>;
  registerUser: (phone: string, name: string, password: string) => Promise<void>;
  logoutUser: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("hasn_token"));
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    const storedToken = localStorage.getItem("hasn_token");
    setAuthTokenGetter(() => localStorage.getItem("hasn_token"));
    if (storedToken) {
      getMe()
        .then((u: unknown) => setUser(u as AuthUser))
        .catch(() => {
          setUser(null);
          setToken(null);
          localStorage.removeItem("hasn_token");
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const loginUser = async (phone: string, password: string) => {
    const res = await login({ phone, password });
    const tok = (res as any).token as string;
    const u = (res as any).user as AuthUser;
    localStorage.setItem("hasn_token", tok);
    setAuthTokenGetter(() => localStorage.getItem("hasn_token"));
    setToken(tok);
    setUser(u);
  };

  const registerUser = async (phone: string, name: string, password: string) => {
    const res = await register({ phone, name, password });
    const tok = (res as any).token as string;
    const u = (res as any).user as AuthUser;
    localStorage.setItem("hasn_token", tok);
    setAuthTokenGetter(() => localStorage.getItem("hasn_token"));
    setToken(tok);
    setUser(u);
  };

  const logoutUser = () => {
    logout().catch(() => {});
    localStorage.removeItem("hasn_token");
    setToken(null);
    setUser(null);
    queryClient.clear();
  };

  const refreshUser = async () => {
    try {
      const u = await getMe();
      setUser(u as unknown as AuthUser);
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, loginUser, registerUser, logoutUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
