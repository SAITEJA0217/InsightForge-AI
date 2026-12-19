'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { UserProfile } from '@/types';

export interface ClientSessionUser {
  uid: string;
  email: string;
  displayName: string;
  authMode: 'firebase' | 'demo';
}

interface AuthContextValue {
  user: ClientSessionUser | null;
  profile: UserProfile | null;
  loading: boolean;
  firebaseEnabled: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (params: {
    displayName: string;
    email: string;
    password: string;
    companyName?: string;
  }) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  updateProfileState: (nextProfile: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Server returned non-JSON response (HTTP ${res.status}). Please check server logs.`);
  }
  return (await res.json()) as T;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ClientSessionUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const firebaseEnabled = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          authenticated: boolean;
          user: ClientSessionUser | null;
          profile: UserProfile | null;
        };
        setUser(data.user);
        setProfile(data.profile);
      } else {
        setUser(null);
        setProfile(null);
      }
    } catch {
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session', { cache: 'no-store' })
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          const data = (await res.json()) as {
            authenticated: boolean;
            user: ClientSessionUser | null;
            profile: UserProfile | null;
          };
          if (active) {
            setUser(data.user);
            setProfile(data.profile);
          }
        } else {
          setUser(null);
          setProfile(null);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setProfile(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      if (firebaseEnabled) {
        const [{ signInWithEmailAndPassword }, { getFirebaseAuth }] = await Promise.all([
          import('firebase/auth'),
          import('@/lib/firebase/client'),
        ]);
        const auth = getFirebaseAuth();
        if (auth) {
          const credential = await signInWithEmailAndPassword(auth, email, password);
        const idToken = await credential.user.getIdToken();
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken, displayName: credential.user.displayName }),
        });
        const data = await parseJsonResponse<{
          success: boolean;
          error?: string;
          user: ClientSessionUser;
          profile: UserProfile;
        }>(res);
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to establish server session');
        }
        setUser(data.user);
        setProfile(data.profile);
        return;
        }
      }

      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, mode: 'demo' }),
      });
      const data = await parseJsonResponse<{
        success: boolean;
        error?: string;
        user: ClientSessionUser;
        profile: UserProfile;
      }>(res);
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Invalid email or password');
      }
      setUser(data.user);
      setProfile(data.profile);
    },
    [firebaseEnabled]
  );

  const register = useCallback(
    async (params: {
      displayName: string;
      email: string;
      password: string;
      companyName?: string;
    }) => {
      if (firebaseEnabled) {
        const [{ createUserWithEmailAndPassword }, { getFirebaseAuth }] = await Promise.all([
          import('firebase/auth'),
          import('@/lib/firebase/client'),
        ]);
        const auth = getFirebaseAuth();
        if (auth) {
          const credential = await createUserWithEmailAndPassword(auth, params.email, params.password);
        const idToken = await credential.user.getIdToken();
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idToken,
            displayName: params.displayName,
            companyName: params.companyName,
          }),
        });
        const data = await parseJsonResponse<{
          success: boolean;
          error?: string;
          user: ClientSessionUser;
          profile: UserProfile;
        }>(res);
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to register user');
        }
        setUser(data.user);
        setProfile(data.profile);
        return;
        }
      }

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await parseJsonResponse<{
        success: boolean;
        error?: string;
        user: ClientSessionUser;
        profile: UserProfile;
      }>(res);
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Registration failed');
      }
      setUser(data.user);
      setProfile(data.profile);
    },
    [firebaseEnabled]
  );

  const loginDemo = useCallback(async () => {
    const res = await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'demo@insightforge.ai',
        password: 'demo-password',
        displayName: 'Demo Workspace User',
        mode: 'demo',
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to start demo session');
    }
    setUser(data.user);
    setProfile(data.profile);
  }, []);

  const logout = useCallback(async () => {
    if (firebaseEnabled) {
      try {
        const [{ signOut: firebaseSignOut }, { getFirebaseAuth }] = await Promise.all([
          import('firebase/auth'),
          import('@/lib/firebase/client'),
        ]);
        const auth = getFirebaseAuth();
        if (auth) {
          await firebaseSignOut(auth);
        }
      } catch {
        // Ignore client sign-out error and clear server cookie
      }
    }
    await fetch('/api/auth/session', { method: 'DELETE' });
    setUser(null);
    setProfile(null);
  }, [firebaseEnabled]);

  const updateProfileState = useCallback((nextProfile: UserProfile) => {
    setProfile(nextProfile);
    setUser((prev) =>
      prev
        ? {
            ...prev,
            displayName: nextProfile.displayName || prev.displayName,
          }
        : prev
    );
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        firebaseEnabled,
        login,
        register,
        loginDemo,
        logout,
        refreshSession,
        updateProfileState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
