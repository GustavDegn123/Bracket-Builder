"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Bracket from "@/components/Bracket";
import { computeStandings } from "@/lib/groups";
import { deleteHistoryEntry, fetchHistoryEntry, type HistoryEntry } from "@/lib/history";

export default function HistoryDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [entry, setEntry] = useState<HistoryEntry | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchHistoryEntry(params.id)
      .then(setEntry)
      .catch((err) => setError(err instanceof Error ? err.message : "Kunne ikke hente turneringen."));
  }, [params.id]);

  async function handleDelete() {
    if (!entry) return;
    if (!window.confirm(`Slet "${entry.tournament_name}" fra historikken? Dette kan ikke fortrydes.`)) return;
    try {
      await deleteHistoryEntry(entry.id);
      router.push("/history");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke slette turneringen.");
    }
  }

  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-6 sm:px-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-red-700">🦆 Bracket Builder</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            {entry ? entry.tournament_name : "Historik"}
          </h1>
        </div>
        <div className="flex gap-2">
          {entry && (
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
            >
              Slet
            </button>
          )}
          <Link
            href="/history"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-300 hover:text-red-700"
          >
            Tilbage til historik
          </Link>
        </div>
      </header>

      <main className="flex-1 overflow-x-auto px-6 py-10 sm:px-10">
        {error && <p className="text-sm font-medium text-red-600">{error}</p>}
        {!error && entry === undefined && <p className="text-sm text-slate-500">Henter turnering…</p>}
        {entry === null && <p className="text-sm text-slate-500">Turneringen blev ikke fundet.</p>}

        {entry && (
          <div className="flex flex-col gap-8">
            {entry.group_data && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {entry.group_data.groups.map((group) => {
                  const standings = computeStandings(group, entry.group_data!.scores);
                  return (
                    <section key={group.index} className="rounded-2xl border border-slate-200 p-4 sm:p-6">
                      <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-red-700">🦆 {group.name}</h3>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-left text-slate-400">
                            <th className="pb-1 font-medium">Hold</th>
                            <th className="pb-1 text-center font-medium">K</th>
                            <th className="pb-1 text-center font-medium">S</th>
                            <th className="pb-1 text-center font-medium">U</th>
                            <th className="pb-1 text-center font-medium">T</th>
                            <th className="pb-1 text-center font-medium">+/-</th>
                            <th className="pb-1 text-center font-medium">P</th>
                          </tr>
                        </thead>
                        <tbody>
                          {standings.map((row, i) => (
                            <tr
                              key={row.team.id}
                              className={[
                                "border-t border-slate-100",
                                i < entry.group_data!.advancePerGroup ? "bg-red-50/60 font-medium text-slate-900" : "text-slate-600",
                              ].join(" ")}
                            >
                              <td className="truncate py-1.5">{row.team.name}</td>
                              <td className="text-center">{row.played}</td>
                              <td className="text-center">{row.wins}</td>
                              <td className="text-center">{row.draws}</td>
                              <td className="text-center">{row.losses}</td>
                              <td className="text-center">{row.goalDiff}</td>
                              <td className="text-center font-semibold">{row.points}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </section>
                  );
                })}
              </div>
            )}

            <Bracket bracket={entry.bracket_data} />
          </div>
        )}
      </main>
    </div>
  );
}
