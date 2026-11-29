import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AdminPortalAuthMode = 'env' | 'claimed' | 'unconfigured';

interface AdminAuthContextValue {
  adminToken: string | null;
  adminUserId: string | null;
  isAdminPortalAuthenticated: boolean;
  authMode: AdminPortalAuthMode;
  statusLoading: boolean;
  refreshPortalStatus: () => Promise<void>;
  setupAdminPortal: (userId: string, password: string) => Promise<void>;
  loginAdminPortal: (userId: string, password: string) => Promise<void>;
  logoutAdminPortal: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  // Strictly held in React memory (never persisted to localStorage or sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUserId, setAdminUserId] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<AdminPortalAuthMode>('unconfigured');
  const [statusLoading, setStatusLoading] = useState(true);

  const refreshPortalStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/auth/status', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error('Unable to check admin portal status');
      }
      const data = (await res.json()) as {
        configured?: boolean;
        mode?: AdminPortalAuthMode;
      };
      setAuthMode(data.mode || (data.configured ? 'env' : 'unconfigured'));
    } catch {
      setAuthMode('unconfigured');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPortalStatus();
  }, [refreshPortalStatus]);

  // Periodically verify active in-memory token against server
  useEffect(() => {
    if (!adminToken) return;
    let cancelled = false;

    const verifyToken = async () => {
      try {
        const res = await fetch('/api/admin/auth/verify', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${adminToken}`,
            Accept: 'application/json',
          },
        });
        if (!res.ok && !cancelled) {
          setAdminToken(null);
          setAdminUserId(null);
        }
      } catch {
        // Keep session until next check if transient network blip
      }
    };

    const interval = window.setInterval(verifyToken, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [adminToken]);

  const setupAdminPortal = useCallback(async (userId: string, password: string) => {
    const res = await fetch('/api/admin/auth/setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ userId: userId.trim(), password }),
    });
    const data = (await res.json()) as {
      token?: string;
      userId?: string;
      mode?: AdminPortalAuthMode;
      error?: string;
    };
    if (!res.ok || !data.token) {
      throw new Error(data.error || 'Failed to create Admin User ID & Password.');
    }
    setAdminToken(data.token);
    setAdminUserId(data.userId || userId.trim());
    setAuthMode(data.mode || 'claimed');
  }, []);

  const loginAdminPortal = useCallback(async (userId: string, password: string) => {
    const res = await fetch('/api/admin/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ userId: userId.trim(), password }),
    });
    const data = (await res.json()) as {
      token?: string;
      userId?: string;
      mode?: AdminPortalAuthMode;
      error?: string;
    };
    if (!res.ok || !data.token) {
      throw new Error(data.error || 'Invalid Admin User ID or Password.');
    }
    setAdminToken(data.token);
    setAdminUserId(data.userId || userId.trim());
    if (data.mode) {
      setAuthMode(data.mode);
    }
  }, []);

  const logoutAdminPortal = useCallback(async () => {
    const currentToken = adminToken;
    setAdminToken(null);
    setAdminUserId(null);
    if (currentToken) {
      try {
        await fetch('/api/admin/auth/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${currentToken}`,
            Accept: 'application/json',
          },
        });
      } catch {
        // Ignore network errors during logout
      }
    }
  }, [adminToken]);

  return (
    <AdminAuthContext.Provider
      value={{
        adminToken,
        adminUserId,
        isAdminPortalAuthenticated: Boolean(adminToken && adminUserId),
        authMode,
        statusLoading,
        refreshPortalStatus,
        setupAdminPortal,
        loginAdminPortal,
        logoutAdminPortal,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
