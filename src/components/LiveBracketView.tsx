"use client";

import { useEffect, useState } from "react";
import { generateBracket } from "@/lib/bracket";
import { buildGroups, computeStandings, toBracketSize } from "@/lib/groups";
import { fetchLiveTournament, subscribeToLive, type LiveTournamentRow } from "@/lib/live";
import Bracket from "@/components/Bracket";

interface LiveBracketViewProps {
  slug: string;
}

export default function LiveBracketView({ slug }: LiveBracketViewProps) {
  const [row, setRow] = useState<LiveTournamentRow | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLiveTournament(slug)
      .then(setRow)
      .catch((err) => setError(err instanceof Error ? err.message : "Kunne ikke hente live-turneringen."));
  }, [slug]);

  useEffect(() => subscribeToLive(slug, setRow), [slug]);

  if (error) {
    return <p className="px-6 py-8 text-sm font-medium text-red-600">{error}</p>;
  }

  if (row === undefined) {
    return <p className="px-6 py-8 text-sm text-slate-500">Henter live-turnering…</p>;
  }

  if (row === null) {
    return <p className="px-6 py-8 text-sm text-slate-500">Denne live-turnering findes ikke.</p>;
  }

  const state = row.state;
  const showGroupStage = state.hasGroupStage && !state.groupStageLocked;
  const knockoutTeams = state.hasGroupStage ? state.knockoutTeams : state.teams;
  const knockoutSize = state.hasGroupStage ? toBracketSize(state.groupCount * state.advancePerGroup) : state.size;
  const bracketData =
    !showGroupStage && knockoutSize ? generateBracket(knockoutTeams, knockoutSize, state.format, state.picks) : null;
  const groups = showGroupStage ? buildGroups(state.teams, state.groupCount) : [];

  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-6 sm:px-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-red-700">🦆 Bracket Builder</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{row.name}</h1>
        </div>
        <span
          className={[
            "rounded-lg px-3 py-2 text-sm font-medium",
            row.status === "active" ? "bg-red-700 text-white" : "bg-slate-100 text-slate-500",
          ].join(" ")}
        >
          {row.status === "active" ? "🔴 LIVE" : "Afsluttet"}
        </span>
      </header>

      <main className="flex-1 overflow-x-auto px-6 py-10 sm:px-10">
        {showGroupStage ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {groups.map((group) => {
              const standings = computeStandings(group, state.groupScores);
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
                      {standings.map((standing, i) => (
                        <tr
                          key={standing.team.id}
                          className={[
                            "border-t border-slate-100",
                            i < state.advancePerGroup ? "bg-red-50/60 font-medium text-slate-900" : "text-slate-600",
                          ].join(" ")}
                        >
                          <td className="truncate py-1.5">{standing.team.name}</td>
                          <td className="text-center">{standing.played}</td>
                          <td className="text-center">{standing.wins}</td>
                          <td className="text-center">{standing.draws}</td>
                          <td className="text-center">{standing.losses}</td>
                          <td className="text-center">{standing.goalDiff}</td>
                          <td className="text-center font-semibold">{standing.points}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              );
            })}
          </div>
        ) : (
          bracketData && <Bracket bracket={bracketData} />
        )}
      </main>
    </div>
  );
}
