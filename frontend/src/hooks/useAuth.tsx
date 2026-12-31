import React, { createContext, useContext, useMemo, useState } from 'react';
import { apiFetch, clearStoredAuth, getStoredToken, getStoredUserJson, setStoredAuth } from '../api/client';
import { AuthUser, Permission, RegisterPayload, Role } from '../types/api';
import { getEffectivePermissions } from '../utils/rbac';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  permissions: Permission[];
  login: (username: string, password: string) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  logout: () => void;
  hasAnyRole: (roles: Role[]) => boolean;
  hasPermission: (permission: Permission) => boolean;
  hasAnyPermission: (permissions: Permission[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadInitialUser(): AuthUser | null {
  const raw = getStoredUserJson();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(loadInitialUser);
  const [token, setToken] = useState<string | null>(getStoredToken);

  const persistAuth = (data: AuthUser) => {
    const jwt = data.accessToken || data.token || null;
    if (jwt) {
      setStoredAuth(jwt, JSON.stringify(data));
      setToken(jwt);
    }
    setUser(data);
    return data;
  };

  const login = async (username: string, password: string) => {
    const data = await apiFetch<AuthUser>('/api/v1/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ username, password }),
    });
    return persistAuth(data);
  };

  const register = async (payload: RegisterPayload) => {
    const data = await apiFetch<AuthUser>('/api/v1/auth/register', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(payload),
    });
    return persistAuth(data);
  };

  const logout = () => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
  };

  const permissions = useMemo<Permission[]>(() => {
    if (!user) return [];
    return getEffectivePermissions(user.role, user.permissions);
  }, [user]);

  const hasAnyRole = (roles: Role[]) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  const hasPermission = (permission: Permission) => {
    return permissions.includes(permission);
  };

  const hasAnyPermission = (required: Permission[]) => {
    return required.some((p) => permissions.includes(p));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        permissions,
        login,
        register,
        logout,
        hasAnyRole,
        hasPermission,
        hasAnyPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
