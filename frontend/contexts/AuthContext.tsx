"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { authService } from "@/services/auth.service";
import { ApiError, getErrorMessage, onUnauthorized } from "@/services/api";
import { clearStoredToken, getStoredToken, setStoredToken } from "@/lib/token";
import type { LoginInput, RegisterInput, User } from "@/types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  authError: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginInput) => Promise<User>;
  register: (payload: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  updateUser: (nextUser: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const stored = getStoredToken();
    if (!stored) {
      setUser(null);
      setToken(null);
      setAuthError(null);
      setIsLoading(false);
      return null;
    }

    setToken(stored);
    setAuthError(null);
    setIsLoading(true);
    try {
      const response = await authService.me();
      setUser(response.data);
      return response.data;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearStoredToken();
        setToken(null);
        setUser(null);
        setAuthError(null);
      } else {
        setAuthError(
          getErrorMessage(
            error,
            "Tidak dapat terhubung ke server untuk memverifikasi sesi."
          )
        );
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    return onUnauthorized(() => {
      clearStoredToken();
      setToken(null);
      setUser(null);
      setAuthError(null);
    });
  }, []);

  const login = useCallback(async (payload: LoginInput): Promise<User> => {
    const response = await authService.login(payload);
    setStoredToken(response.data.token);
    setToken(response.data.token);
    setUser(response.data.user);
    setAuthError(null);
    return response.data.user;
  }, []);

  const register = useCallback(async (payload: RegisterInput): Promise<User> => {
    const response = await authService.register(payload);
    // Registration only creates the account; never authenticate or store tokens automatically.
    clearStoredToken();
    setToken(null);
    setUser(null);
    setAuthError(null);
    return response.data.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      if (getStoredToken()) {
        await authService.logout();
      }
    } catch {
      // Clear local session even if backend token revocation fails
    } finally {
      clearStoredToken();
      setToken(null);
      setUser(null);
      setAuthError(null);
    }
  }, []);

  const updateUser = useCallback((nextUser: User) => {
    setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        authError,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === "admin",
        login,
        register,
        logout,
        refreshUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider");
  }
  return ctx;
}
