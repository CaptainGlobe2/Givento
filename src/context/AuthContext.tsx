'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { db } from '../lib/database';

interface AuthResult {
  error?: string;
  needsEmailVerification?: boolean;
}

interface SignUpPayload {
  fullName: string;
  phone?: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isConfigured: boolean;
  displayName: string;
  customerPhone: string;
  customerEmail: string;
  authPromptOpen: boolean;
  authPromptReason: string;
  requireAuth: (reason: string, onAuthenticated?: () => void) => boolean;
  closeAuthPrompt: () => void;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (payload: SignUpPayload) => Promise<AuthResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function syncLoggedInUser(authUser: User | null) {
  if (!authUser || !authUser.email) return;
  const meta = (authUser.user_metadata || {}) as Record<string, unknown>;
  const fullName =
    typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name.trim()
      : authUser.email.split('@')[0];
  const phone = typeof meta.phone === 'string' ? meta.phone.trim() : '';

  const payload = {
    id: authUser.id,
    email: authUser.email,
    fullName,
    phone: phone || undefined,
    role: 'customer' as const,
  };

  try {
    await db.upsertCustomerUser(payload);
  } catch {
    // ignore
  }

  try {
    await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // ignore network errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [authPromptReason, setAuthPromptReason] = useState(
    'Sign in with your email to save to wishlist, add to cart, or complete your purchase.'
  );
  const pendingActionRef = useRef<(() => void) | null>(null);
  const lastSyncedUserIdRef = useRef<string | null>(null);

  const runPendingActionIfAny = useCallback(() => {
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    setAuthPromptOpen(false);
    if (action) {
      Promise.resolve().then(() => action());
    }
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }

    let active = true;

    client.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const sessionUser = data.session?.user ?? null;
        setUser(sessionUser);
        setLoading(false);
        if (sessionUser && lastSyncedUserIdRef.current !== sessionUser.id) {
          lastSyncedUserIdRef.current = sessionUser.id;
          syncLoggedInUser(sessionUser);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      setLoading(false);
      if (sessionUser && lastSyncedUserIdRef.current !== sessionUser.id) {
        lastSyncedUserIdRef.current = sessionUser.id;
        syncLoggedInUser(sessionUser);
      }
      if (!sessionUser) {
        lastSyncedUserIdRef.current = null;
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const requireAuth = useCallback(
    (reason: string, onAuthenticated?: () => void): boolean => {
      if (user) {
        if (onAuthenticated) {
          onAuthenticated();
        }
        return true;
      }
      pendingActionRef.current = onAuthenticated ?? null;
      setAuthPromptReason(reason);
      setAuthPromptOpen(true);
      return false;
    },
    [user]
  );

  const closeAuthPrompt = useCallback(() => {
    pendingActionRef.current = null;
    setAuthPromptOpen(false);
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const meta = (user?.user_metadata || {}) as Record<string, unknown>;
    const rawName = typeof meta.full_name === 'string' ? meta.full_name.trim() : '';
    const rawEmail = user?.email || '';
    const displayName = rawName || (rawEmail ? rawEmail.split('@')[0] : 'Guest');
    const customerPhone = typeof meta.phone === 'string' ? meta.phone.trim() : '';

    return {
      user,
      loading,
      isConfigured: isSupabaseConfigured,
      displayName,
      customerPhone,
      customerEmail: rawEmail,
      authPromptOpen,
      authPromptReason,
      requireAuth,
      closeAuthPrompt,
      async signIn(email: string, password: string): Promise<AuthResult> {
        if (!supabase) {
          return { error: 'Customer login service is not configured yet.' };
        }
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          return { error: error.message };
        }
        if (data.user) {
          setUser(data.user);
          lastSyncedUserIdRef.current = data.user.id;
          await syncLoggedInUser(data.user);
          runPendingActionIfAny();
        }
        return {};
      },
      async signUp(payload: SignUpPayload): Promise<AuthResult> {
        if (!supabase) {
          return { error: 'Customer registration service is not configured yet.' };
        }
        const cleanEmail = payload.email.trim();
        const cleanName = payload.fullName.trim();
        const cleanPhone = (payload.phone || '').trim();

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: payload.password,
          options: {
            data: {
              full_name: cleanName,
              phone: cleanPhone,
              role: 'customer',
            },
          },
        });
        if (error) {
          return { error: error.message };
        }
        if (data.user) {
          // Record user in admin users list immediately upon registration
          await syncLoggedInUser(data.user);
        }
        if (data.user && !data.session) {
          return { needsEmailVerification: true };
        }
        if (data.user && data.session) {
          setUser(data.user);
          lastSyncedUserIdRef.current = data.user.id;
          runPendingActionIfAny();
        }
        return {};
      },
      async signOut(): Promise<void> {
        if (supabase) {
          await supabase.auth.signOut();
        }
        lastSyncedUserIdRef.current = null;
        setUser(null);
      },
    };
  }, [
    user,
    loading,
    authPromptOpen,
    authPromptReason,
    requireAuth,
    closeAuthPrompt,
    runPendingActionIfAny,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
