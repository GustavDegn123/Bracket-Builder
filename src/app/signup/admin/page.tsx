"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createSignupSession, fetchSignupSessions } from "@/lib/signup";
import type { SignupSession } from "@/lib/types";

export default function SignupAdminPage() {
  const [sessions, setSessions] = useState<SignupSession[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  useEffect(() => {
    fetchSignupSessions()
      .then(setSessions)
      .catch((err) => setError(err instanceof Error ? err.message : "Kunne ikke hente tilmeldinger."));
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const session = await createSignupSession(name.trim());
      setSessions((prev) => [session, ...(prev ?? [])]);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke oprette tilmeldingen.");
    } finally {
      setCreating(false);
    }
  }

  function handleCopy(slug: string) {
    const url = `${window.location.origin}/signup/${slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug((s) => (s === slug ? null : s)), 2000);
    });
  }

  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="border-b border-slate-100 px-6 py-6 sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-red-700">🦆 Bracket Builder</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Tilmelding – admin</h1>
      </header>

      <main className="flex-1 px-6 py-8 sm:px-10">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
          <form onSubmit={handleCreate} className="flex flex-col gap-2">
            <label htmlFor="sessionName" className="text-sm font-medium text-slate-700">
              Opret ny tilmelding
            </label>
            <div className="flex gap-2">
              <input
                id="sessionName"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="F.eks. Sommerturneringen 2026"
                className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 shadow-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
              />
              <button
                type="submit"
                disabled={creating || !name.trim()}
                className="rounded-xl bg-red-700 px-6 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                Opret
              </button>
            </div>
          </form>

          {error && <p className="text-sm font-medium text-red-600">{error}</p>}

          {sessions === null && !error && <p className="text-sm text-slate-500">Henter tilmeldinger…</p>}

          {sessions?.length === 0 && <p className="text-sm text-slate-500">Ingen tilmeldinger oprettet endnu.</p>}

          {sessions && sessions.length > 0 && (
            <ul className="flex flex-col gap-3">
              {sessions.map((session) => (
                <li key={session.id} className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-slate-900">{session.name}</p>
                      <span
                        className={[
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          session.status === "open" ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-500",
                        ].join(" ")}
                      >
                        {session.status === "open" ? "Åben" : "Lukket"}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500">/signup/{session.slug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(session.slug)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
                  >
                    {copiedSlug === session.slug ? "Kopieret!" : "Kopiér link"}
                  </button>
                  <Link
                    href={`/signup/admin/${session.slug}`}
                    className="rounded-lg bg-red-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-red-800"
                  >
                    Åbn
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
