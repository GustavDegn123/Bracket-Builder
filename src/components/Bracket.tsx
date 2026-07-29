"use client";

import Image from "next/image";
import { forwardRef } from "react";
import type { BracketData } from "@/lib/types";
import { computeSectionLayout, COLUMN_GAP, ROUND_HEADER_HEIGHT } from "@/lib/layout";
import BracketRound from "./BracketRound";
import BracketMatch from "./BracketMatch";

interface BracketProps {
  bracket: BracketData;
  onSelectWinner?: (matchId: string, teamId: string | null) => void;
  swapMode?: boolean;
  swapSelectedId?: string | null;
  onSwapSelect?: (teamId: string) => void;
}

function ConnectedRounds({
  rounds,
  accent,
  lineColor,
  onSelectWinner,
  swapMode,
  swapSelectedId,
  onSwapSelect,
}: {
  rounds: BracketData["winnersRounds"];
  accent: "winners" | "losers";
  lineColor: string;
  onSelectWinner?: (matchId: string, teamId: string | null) => void;
  swapMode?: boolean;
  swapSelectedId?: string | null;
  onSwapSelect?: (teamId: string) => void;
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
              swapMode={swapMode}
              swapSelectedId={swapSelectedId}
              onSwapSelect={onSwapSelect}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const Bracket = forwardRef<HTMLDivElement, BracketProps>(function Bracket(
  { bracket, onSelectWinner, swapMode, swapSelectedId, onSwapSelect },
  ref
) {
  const { format, winnersRounds, losersRounds, grandFinal, champion, isComplete } = bracket;

  return (
    <div ref={ref} className="flex flex-col gap-8 bg-white p-2">
      <section className="rounded-2xl bg-red-50/40 p-4 sm:p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-red-700">🦆 Winners Bracket</h3>
        <ConnectedRounds
          rounds={winnersRounds}
          accent="winners"
          lineColor="#f87171"
          onSelectWinner={onSelectWinner}
          swapMode={swapMode}
          swapSelectedId={swapSelectedId}
          onSwapSelect={onSwapSelect}
        />
      </section>

      {format === "double" && losersRounds.length > 0 && (
        <section className="rounded-2xl bg-red-100/50 p-4 sm:p-6">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-red-900">🦆 Losers Bracket</h3>
          <ConnectedRounds
            rounds={losersRounds}
            accent="losers"
            lineColor="#991b1b"
            onSelectWinner={onSelectWinner}
            swapMode={swapMode}
            swapSelectedId={swapSelectedId}
            onSwapSelect={onSwapSelect}
          />
        </section>
      )}

      {format === "double" && grandFinal.length > 0 && (
        <section className="rounded-2xl border border-red-200 bg-white p-4 sm:p-6">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-red-700">🦆 Grand Final</h3>
          <div className="flex flex-wrap gap-6">
            {grandFinal.map((match, i) => (
              <div key={match.id}>
                <div className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                  {i === 0 ? "Grand Final" : "Bracket Reset"}
                </div>
                <BracketMatch match={match} accent="grandfinal" onSelectWinner={onSelectWinner} swapMode={swapMode} />
              </div>
            ))}
          </div>
        </section>
      )}

      {isComplete && champion && (
        <div className="relative mx-auto flex w-full max-w-md items-end justify-center overflow-hidden rounded-2xl border border-red-200 shadow-sm">
          <Image src="/champion.gif" alt="" width={480} height={480} unoptimized className="w-full h-auto" />
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-red-900/90 to-transparent px-4 pb-4 pt-10 text-center">
            <p className="text-lg font-semibold text-white">
              <span className="mr-2">🏆</span>
              {champion.name} vinder turneringen
            </p>
          </div>
        </div>
      )}
    </div>
  );
});

export default Bracket;
