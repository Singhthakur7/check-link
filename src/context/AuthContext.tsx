import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { checkIsAdmin, ensureUserProfile } from '../services/authService';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  refreshAdminStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshAdminStatus = async () => {
    const current = auth.currentUser;
    if (!current) {
      setIsAdmin(false);
      return;
    }
    try {
      await current.reload();
      await current.getIdToken(true);
    } catch {
      // Ignore reload errors when offline
    }
    const admin = await checkIsAdmin(auth.currentUser);
    setIsAdmin(admin);
  };

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let activeRun = 0;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      const runId = ++activeRun;

      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      // Keep loading=true while resolving profile & admin privileges so AdminProtectedRoute
      // never flashes "Admin Access Required" right after sign-in.
      setLoading(true);
      setUser(firebaseUser);

      try {
        await ensureUserProfile(firebaseUser);
      } catch {
        // Handled cleanly if offline/unverified
      }

      const adminStatus = await checkIsAdmin(firebaseUser);
      if (runId !== activeRun) return;
      setIsAdmin(adminStatus);

      unsubProfile = onSnapshot(
        doc(db, 'users', firebaseUser.uid),
        (snap) => {
          if (runId !== activeRun) return;
          setProfile(snap.exists() ? (snap.data() as UserProfile) : null);
          setLoading(false);
        },
        (error) => {
          if (runId !== activeRun) return;
          console.warn('Profile snapshot warning:', error.message);
          setLoading(false);
        }
      );
    });

    return () => {
      activeRun++;
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, isAdmin, loading, refreshAdminStatus }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
