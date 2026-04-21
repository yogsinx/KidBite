import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, tokenStore, User, formatApiError } from '../lib/api';

type AuthState = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    email: string;
    password: string;
    baby_name: string;
    baby_age_months: number;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  updateProfile: (data: { baby_name?: string; baby_age_months?: number }) => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const token = await tokenStore.get();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get<User>('/auth/me');
      setUser(data);
    } catch {
      await tokenStore.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (email: string, password: string) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      await tokenStore.set(data.access_token);
      setUser(data.user);
    } catch (e) {
      throw new Error(formatApiError(e));
    }
  };

  const register = async (input: {
    email: string;
    password: string;
    baby_name: string;
    baby_age_months: number;
  }) => {
    try {
      const { data } = await api.post('/auth/register', input);
      await tokenStore.set(data.access_token);
      setUser(data.user);
    } catch (e) {
      throw new Error(formatApiError(e));
    }
  };

  const logout = async () => {
    await tokenStore.clear();
    setUser(null);
  };

  const updateProfile = async (data: { baby_name?: string; baby_age_months?: number }) => {
    try {
      const { data: u } = await api.patch<User>('/auth/profile', data);
      setUser(u);
    } catch (e) {
      throw new Error(formatApiError(e));
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
