"use client";

import { computeStandings, isGroupStageComplete } from "@/lib/groups";
import type { Group, GroupScoreMap } from "@/lib/types";

interface GroupStageProps {
  groups: Group[];
  scores: GroupScoreMap;
  advancePerGroup: number;
  onScoreChange: (matchId: string, teamAScore: number | null, teamBScore: number | null) => void;
  onContinue: () => void;
}

function ScoreInput({ value, onChange }: { value: number | null | undefined; onChange: (v: number | null) => void }) {
  return (
    <input
      type="number"
      min={0}
      inputMode="numeric"
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? null : Math.max(0, Math.round(Number(e.target.value))))}
      className="w-14 rounded-lg border border-slate-200 px-2 py-1.5 text-center text-sm text-slate-900 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
    />
  );
}

export default function GroupStage({ groups, scores, advancePerGroup, onScoreChange, onContinue }: GroupStageProps) {
  const complete = isGroupStageComplete(groups, scores);

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {groups.map((group) => {
          const standings = computeStandings(group, scores);
          return (
            <section key={group.index} className="rounded-2xl border border-slate-200 p-4 sm:p-6">
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-red-700">🦆 {group.name}</h3>

              <div className="mb-5 flex flex-col gap-2">
                {group.matches.map((match) => {
                  const score = scores[match.id];
                  return (
                    <div key={match.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                      <span className="flex-1 truncate text-slate-700">{match.teamA.name}</span>
                      <div className="flex items-center gap-2">
                        <ScoreInput
                          value={score?.[0]}
                          onChange={(v) => onScoreChange(match.id, v, score?.[1] ?? null)}
                        />
                        <span className="text-slate-400">–</span>
                        <ScoreInput
                          value={score?.[1]}
                          onChange={(v) => onScoreChange(match.id, score?.[0] ?? null, v)}
                        />
                      </div>
                      <span className="flex-1 truncate text-right text-slate-700">{match.teamB.name}</span>
                    </div>
                  );
                })}
              </div>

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
                      className={["border-t border-slate-100", i < advancePerGroup ? "bg-red-50/60 font-medium text-slate-900" : "text-slate-600"].join(" ")}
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

      <button
        type="button"
        disabled={!complete}
        onClick={onContinue}
        className="w-full rounded-xl bg-red-700 px-6 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
      >
        {complete ? "Fortsæt til slutspil" : "Udfyld alle kampe for at fortsætte"}
      </button>
    </div>
  );
}
