"use client";

import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

const ALLOWED_EMAIL_SUFFIX = "@intro.doek.dk";
const WRONG_DOMAIN_ERROR = "Kun @intro.doek.dk-konti har adgang.";

interface UseAuthResult {
  user: User | null;
  loading: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

export function useAuth(): UseAuthResult {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function handleUser(nextUser: User | null) {
      if (nextUser && !nextUser.email?.toLowerCase().endsWith(ALLOWED_EMAIL_SUFFIX)) {
        await supabase.auth.signOut();
        if (cancelled) return;
        setError(WRONG_DOMAIN_ERROR);
        setUser(null);
        setLoading(false);
        return;
      }
      if (cancelled) return;
      setError(null);
      setUser(nextUser);
      setLoading(false);
    }

    supabase.auth.getSession().then(({ data }) => handleUser(data.session?.user ?? null));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      handleUser(session?.user ?? null);
    });

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async () => {
    setError(null);
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname + window.location.search },
    });
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  return { user, loading, error, signIn, signOut };
}
