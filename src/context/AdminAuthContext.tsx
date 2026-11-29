import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface AdminAuthContextValue {
  adminToken: string | null;
  adminUserId: string | null;
  isAdminPortalAuthenticated: boolean;
  statusLoading: boolean;
  loginAdminPortal: (userId: string, password: string) => Promise<void>;
  logoutAdminPortal: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

function extractApiErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const record = payload as Record<string, unknown>;
  if (typeof record.error === 'string' && record.error.trim()) {
    return record.error.trim();
  }
  if (record.error && typeof record.error === 'object') {
    const nested = record.error as Record<string, unknown>;
    if (typeof nested.message === 'string' && nested.message.trim()) {
      return nested.message.trim();
    }
  }
  if (typeof record.message === 'string' && record.message.trim()) {
    return record.message.trim();
  }
  return fallback;
}

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  // Strictly held in React memory (never persisted to localStorage or sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUserId, setAdminUserId] = useState<string | null>(null);
  const [statusLoading] = useState(false);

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
        // Keep session until next check on transient network hiccup
      }
    };

    const interval = window.setInterval(verifyToken, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [adminToken]);

  const loginAdminPortal = useCallback(async (userId: string, password: string) => {
    const res = await fetch('/api/admin/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ userId: userId.trim(), password }),
    });

    const contentType = res.headers.get('content-type') || '';
    let data: Record<string, unknown> = {};

    if (contentType.includes('application/json')) {
      try {
        const parsed = await res.json();
        if (parsed && typeof parsed === 'object') {
          data = parsed as Record<string, unknown>;
        }
      } catch {
        data = {};
      }
    }

    if (!res.ok || typeof data.token !== 'string' || !data.token) {
      const fallback =
        res.status === 404
          ? 'Admin authentication service is unavailable. Please redeploy the latest build.'
          : 'Invalid Admin User ID or Password.';
      throw new Error(extractApiErrorMessage(data, fallback));
    }

    setAdminToken(data.token);
    setAdminUserId(
      typeof data.userId === 'string' && data.userId.trim() ? data.userId.trim() : userId.trim()
    );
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
        statusLoading,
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
