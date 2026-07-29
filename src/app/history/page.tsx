"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteHistoryEntry, fetchHistory, type HistoryEntry } from "@/lib/history";

const FORMAT_LABEL: Record<string, string> = {
  single: "Single elimination",
  double: "Double elimination",
};

export default function HistoryPage() {
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchHistory()
      .then(setEntries)
      .catch((err) => setError(err instanceof Error ? err.message : "Kunne ikke hente historik."));
  }, []);

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Slet "${name}" fra historikken? Dette kan ikke fortrydes.`)) return;
    try {
      await deleteHistoryEntry(id);
      setEntries((prev) => prev?.filter((e) => e.id !== id) ?? prev);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke slette turneringen.");
    }
  }

  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-6 sm:px-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-red-700">🦆 Bracket Builder</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Historik</h1>
        </div>
        <Link
          href="/"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
        >
          Tilbage
        </Link>
      </header>

      <main className="flex-1 px-6 py-8 sm:px-10">
        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        {!error && entries === null && <p className="text-sm text-slate-500">Henter historik…</p>}

        {entries?.length === 0 && <p className="text-sm text-slate-500">Ingen afsluttede turneringer endnu.</p>}

        {entries && entries.length > 0 && (
          <ul className="mx-auto flex w-full max-w-2xl flex-col gap-3">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2">
                <Link
                  href={`/history/${entry.id}`}
                  className="flex flex-1 items-center justify-between gap-4 rounded-xl border border-slate-200 px-4 py-3 transition-colors hover:border-red-300"
                >
                  <div>
                    <p className="font-medium text-slate-900">{entry.tournament_name}</p>
                    <p className="text-sm text-slate-500">
                      {FORMAT_LABEL[entry.format] ?? entry.format}
                      {entry.has_group_stage ? " · Gruppespil" : ""} · {entry.team_names.length} hold
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-red-700">🏆 {entry.champion_name}</p>
                    <p className="text-xs text-slate-400">{new Date(entry.created_at).toLocaleDateString("da-DK")}</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(entry.id, entry.tournament_name)}
                  aria-label={`Slet ${entry.tournament_name}`}
                  className="shrink-0 rounded-lg border border-slate-200 p-3 text-slate-400 transition-colors hover:border-red-300 hover:text-red-700"
                >
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                    <path
                      fillRule="evenodd"
                      d="M8.75 1A2.75 2.75 0 006 3.75v.5h-2.75a.75.75 0 000 1.5h.42l.87 10.44A2.75 2.75 0 007.28 19h5.44a2.75 2.75 0 002.74-2.81l.87-10.44h.42a.75.75 0 000-1.5H14v-.5A2.75 2.75 0 0011.25 1h-2.5zM10 6a.75.75 0 01.75.75v6.5a.75.75 0 01-1.5 0v-6.5A.75.75 0 0110 6zm-2.25.75a.75.75 0 00-1.5 0v6.5a.75.75 0 001.5 0v-6.5zm4.5 0a.75.75 0 00-1.5 0v6.5a.75.75 0 001.5 0v-6.5z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
