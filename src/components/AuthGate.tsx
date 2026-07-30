"use client";

import { useAuth } from "@/lib/useAuth";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading, error, signIn, signOut } = useAuth();

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-white">
        <p className="text-sm text-slate-500">Indlæser…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-white px-6 py-16 text-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-red-700">🦆 Bracket Builder</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Log ind for at fortsætte</h1>
        </div>
        {error && <p className="text-sm font-medium text-red-600">{error}</p>}
        <button
          type="button"
          onClick={signIn}
          className="rounded-xl bg-red-700 px-6 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-red-800"
        >
          🦆 Log ind med Google
        </button>
        <p className="text-sm text-slate-500">Kun @intro.doek.dk-konti har adgang.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center justify-end gap-3 border-b border-slate-100 bg-white px-6 py-2 text-sm text-slate-600">
        <span className="truncate">{user.email}</span>
        <button
          type="button"
          onClick={signOut}
          className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
        >
          Log ud
        </button>
      </div>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
