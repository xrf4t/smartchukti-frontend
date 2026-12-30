import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  api,
  clearSession,
  getStoredToken,
  getStoredUser,
  saveSession,
} from '../api/client';
import type { LoginRequest, RegisterRequest, User, UserRole } from '../api/types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (payload: LoginRequest) => Promise<User>;
  register: (payload: RegisterRequest) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getHomePathForRole(role: UserRole): string {
  if (role === 'ADMIN') return '/admin/overview';
  if (role === 'CLIENT') return '/client/dashboard';
  return '/freelancer/dashboard';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<User | null>(() => getStoredUser());

  const login = async (payload: LoginRequest): Promise<User> => {
    const res = await api.login(payload);
    saveSession(res.token, res.user);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload: RegisterRequest): Promise<User> => {
    const res = await api.register(payload);
    saveSession(res.token, res.user);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    clearSession();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
