'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { AuthUserProfile, PermissionCode } from '@sakhisetu/shared-types';
import { apiFetch, getAccessToken, getRefreshToken, setAccessToken, setRefreshToken } from './api';

interface AuthContextValue {
  user: AuthUserProfile | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<AuthUserProfile>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  hasPermission: (perm: PermissionCode) => boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => {
    throw new Error('AuthProvider missing');
  },
  logout: async () => undefined,
  refreshProfile: async () => undefined,
  hasPermission: () => false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<AuthUserProfile>('/auth/me');
      setUser(me);
    } catch {
      setAccessToken(null);
      setRefreshToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const login = async (username: string, password: string) => {
    const res = await apiFetch<{
      accessToken: string;
      refreshToken: string;
      user: AuthUserProfile;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username,
        password,
        deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : 'web',
      }),
    });
    setAccessToken(res.accessToken);
    setRefreshToken(res.refreshToken);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    const rt = getRefreshToken();
    if (rt) {
      try {
        await apiFetch('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken: rt }),
        });
      } catch {
        // ignore network error on logout
      }
    }
    setAccessToken(null);
    setRefreshToken(null);
    setUser(null);
  };

  const hasPermission = (perm: PermissionCode): boolean => {
    if (!user) return false;
    if (user.roles.includes('SUPER_ADMIN')) return true;
    return user.permissions.includes(perm);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshProfile, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
