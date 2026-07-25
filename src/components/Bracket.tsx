"use client";

import { forwardRef } from "react";
import type { BracketData } from "@/lib/types";
import { computeSectionLayout, COLUMN_GAP, ROUND_HEADER_HEIGHT } from "@/lib/layout";
import BracketRound from "./BracketRound";
import BracketMatch from "./BracketMatch";

interface BracketProps {
  bracket: BracketData;
  onSelectWinner?: (matchId: string, teamId: string | null) => void;
}

function ConnectedRounds({
  rounds,
  accent,
  lineColor,
  onSelectWinner,
}: {
  rounds: BracketData["winnersRounds"];
  accent: "winners" | "losers";
  lineColor: string;
  onSelectWinner?: (matchId: string, teamId: string | null) => void;
}) {
  const layout = computeSectionLayout(rounds);
  return (
    <div className="overflow-x-auto pb-2">
      <div className="relative inline-block" style={{ width: layout.width }}>
        <svg
          className="pointer-events-none absolute left-0"
          style={{ top: ROUND_HEADER_HEIGHT, width: layout.width, height: layout.height }}
        >
          {layout.connectors.map((c, i) => (
            <line key={i} x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} stroke={lineColor} strokeWidth={1.5} />
          ))}
        </svg>
        <div className="flex" style={{ gap: COLUMN_GAP }}>
          {rounds.map((round) => (
            <BracketRound
              key={`${round.section}-${round.round}`}
              round={round}
              positions={layout.positions}
              sectionHeight={layout.height}
              accent={accent}
              onSelectWinner={onSelectWinner}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const Bracket = forwardRef<HTMLDivElement, BracketProps>(function Bracket({ bracket, onSelectWinner }, ref) {
  const { format, winnersRounds, losersRounds, grandFinal, champion, isComplete } = bracket;

  return (
    <div ref={ref} className="flex flex-col gap-8 bg-white p-2">
      <section className="rounded-2xl bg-blue-50/40 p-4 sm:p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-blue-700">Winners Bracket</h3>
        <ConnectedRounds rounds={winnersRounds} accent="winners" lineColor="#93c5fd" onSelectWinner={onSelectWinner} />
      </section>

      {format === "double" && losersRounds.length > 0 && (
        <section className="rounded-2xl bg-amber-50/40 p-4 sm:p-6">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-amber-700">Losers Bracket</h3>
          <ConnectedRounds rounds={losersRounds} accent="losers" lineColor="#fcd34d" onSelectWinner={onSelectWinner} />
        </section>
      )}

      {format === "double" && grandFinal.length > 0 && (
        <section className="rounded-2xl border border-blue-200 bg-white p-4 sm:p-6">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-blue-700">Grand Final</h3>
          <div className="flex flex-wrap gap-6">
            {grandFinal.map((match, i) => (
              <div key={match.id}>
                <div className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                  {i === 0 ? "Grand Final" : "Bracket Reset"}
                </div>
                <BracketMatch match={match} accent="grandfinal" onSelectWinner={onSelectWinner} />
              </div>
            ))}
          </div>
        </section>
      )}

      {isComplete && champion && (
        <div className="flex items-center justify-center rounded-2xl border border-blue-200 bg-blue-700 px-6 py-5 text-center shadow-sm">
          <p className="text-lg font-semibold text-white">
            <span className="mr-2">🏆</span>
            {champion.name} vinder turneringen
          </p>
        </div>
      )}
    </div>
  );
});

export default Bracket;
