"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { findUserByCredentials, MOCK_USERS } from "@/lib/mock/users";
import { fetchSessionProfile } from "@/server/auth/profile";
import { User, UserStatus } from "@/types";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  usesSupabase: boolean;
  login: (email: string, password: string) => Promise<User | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function parseMockSession(raw: string | undefined): User | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { id: string };
    return MOCK_USERS.find((u) => u.id === parsed.id) ?? null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const usesSupabase = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadSupabaseUser = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      setUser(null);
      return;
    }

    const profile = await fetchSessionProfile(supabase, session.user.id);
    setUser(profile);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    async function init() {
      try {
        if (usesSupabase) {
          await loadSupabaseUser();

          const supabase = createClient();
          const {
            data: { subscription },
          } = supabase.auth.onAuthStateChange(async (event) => {
            if (cancelled) return;
            if (event === "SIGNED_OUT") {
              setUser(null);
              return;
            }
            if (
              event === "SIGNED_IN" ||
              event === "INITIAL_SESSION"
            ) {
              await loadSupabaseUser();
            }
          });

          unsubscribe = () => subscription.unsubscribe();
          if (!cancelled) setIsLoading(false);
          return;
        }

        const raw =
          typeof document !== "undefined"
            ? document.cookie
                .split("; ")
                .find((row) => row.startsWith("agency_session="))
                ?.split("=")[1]
            : undefined;
        const decoded = raw ? decodeURIComponent(raw) : undefined;
        if (!cancelled) {
          setUser(parseMockSession(decoded));
          setIsLoading(false);
        }
      } catch (error) {
        console.error("[auth] init failed", error);
        if (!cancelled) {
          setUser(null);
          setIsLoading(false);
        }
      }
    }

    void init();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [usesSupabase, loadSupabaseUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      if (usesSupabase) {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

        if (error || !data.user) {
          console.error("[auth] signIn failed", error?.message);
          return null;
        }

        const profile = await fetchSessionProfile(supabase, data.user.id);
        if (!profile) {
          console.error("[auth] profile missing for user", data.user.id);
          await supabase.auth.signOut();
          return null;
        }

        if (profile.status !== UserStatus.ACTIVE) {
          await supabase.auth.signOut();
          return null;
        }

        setUser(profile);
        return profile;
      }

      const found = findUserByCredentials(email, password);
      if (!found) return null;

      document.cookie = `agency_session=${encodeURIComponent(JSON.stringify({ id: found.id }))}; path=/; max-age=${60 * 60 * 24 * 7}`;
      setUser(found);
      return found;
    },
    [usesSupabase],
  );

  const logout = useCallback(async () => {
    if (usesSupabase) {
      const supabase = createClient();
      await supabase.auth.signOut();
      await fetch("/api/v1/auth/logout", { method: "POST" });
      setUser(null);
      return;
    }

    document.cookie = "agency_session=; path=/; max-age=0";
    setUser(null);
  }, [usesSupabase]);

  const value = useMemo(
    () => ({ user, isLoading, usesSupabase, login, logout }),
    [user, isLoading, usesSupabase, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
