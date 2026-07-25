"use client";

import type { BracketRoundData } from "@/lib/types";
import { MATCH_WIDTH, ROUND_HEADER_HEIGHT, type MatchPosition } from "@/lib/layout";
import BracketMatch, { type BracketAccent } from "./BracketMatch";

interface BracketRoundProps {
  round: BracketRoundData;
  positions: Map<string, MatchPosition>;
  sectionHeight: number;
  accent?: BracketAccent;
  onSelectWinner?: (matchId: string, teamId: string | null) => void;
}

export default function BracketRound({ round, positions, sectionHeight, accent = "winners", onSelectWinner }: BracketRoundProps) {
  return (
    <div className="shrink-0" style={{ width: MATCH_WIDTH }}>
      <div
        style={{ height: ROUND_HEADER_HEIGHT }}
        className="flex items-center justify-center text-xs font-medium uppercase tracking-wide text-slate-400"
      >
        {round.label}
      </div>
      <div className="relative" style={{ width: MATCH_WIDTH, height: sectionHeight }}>
        {round.matches.map((match) => {
          const pos = positions.get(match.id);
          return (
            <div key={match.id} className="absolute left-0" style={{ top: pos?.y ?? 0 }}>
              <BracketMatch match={match} accent={accent} onSelectWinner={onSelectWinner} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
