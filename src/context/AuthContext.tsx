import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { UserPublic } from '../shared/types';
import { api, setInMemoryToken } from '../lib/api';

interface AuthContextValue {
  user: UserPublic | null;
  token: string | null;
  loading: boolean;
  setSession: (user: UserPublic, token: string) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const setSession = useCallback((nextUser: UserPublic, nextToken: string) => {
    setInMemoryToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api.getMe();
      setInMemoryToken(data.token);
      setToken(data.token);
      setUser(data.user);
    } catch {
      setInMemoryToken(null);
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setInMemoryToken(null);
      setToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, setSession, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
