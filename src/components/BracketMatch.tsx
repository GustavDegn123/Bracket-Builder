"use client";

import type { Match, Slot } from "@/lib/types";
import { MATCH_HEIGHT, MATCH_WIDTH } from "@/lib/layout";

export type BracketAccent = "winners" | "losers" | "grandfinal";

interface BracketMatchProps {
  match: Match;
  accent?: BracketAccent;
  onSelectWinner?: (matchId: string, teamId: string | null) => void;
  swapMode?: boolean;
  swappable?: boolean;
  swapSelectedId?: string | null;
  onSwapSelect?: (teamId: string) => void;
}

const accentRing: Record<BracketAccent, string> = {
  winners: "border-slate-200 hover:border-red-300",
  losers: "border-slate-200 hover:border-red-500",
  grandfinal: "border-red-200 hover:border-red-400",
};

function TeamRow({
  slot,
  isWinner,
  isDecided,
  isBye,
  clickable,
  highlighted,
  onClick,
}: {
  slot: Slot;
  isWinner: boolean;
  isDecided: boolean;
  isBye: boolean;
  clickable: boolean;
  highlighted?: boolean;
  onClick?: () => void;
}) {
  const isTbd = slot === undefined;
  const isPermanentlyEmpty = slot === null;

  return (
    <button
      type="button"
      disabled={!clickable}
      onClick={onClick}
      className={[
        "flex h-1/2 w-full items-center justify-between gap-2 px-3 text-left text-sm transition-colors",
        clickable ? "cursor-pointer hover:bg-red-50" : "cursor-default",
        isWinner ? "font-semibold text-slate-900" : isDecided ? "text-slate-400" : "text-slate-700",
        isTbd ? "italic text-slate-300" : "",
        isPermanentlyEmpty ? "text-slate-200" : "",
        highlighted ? "bg-red-100 ring-2 ring-inset ring-red-500" : "",
      ].join(" ")}
    >
      <span className="truncate">{isTbd ? "TBD" : isPermanentlyEmpty ? "—" : `${slot.seed}. ${slot.name}`}</span>
      {isBye && slot && <span className="shrink-0 text-[10px] font-medium uppercase tracking-wide text-slate-300">Bye</span>}
      {isWinner && (
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5 shrink-0 text-red-600">
          <path
            fillRule="evenodd"
            d="M16.704 5.29a1 1 0 010 1.415l-7.25 7.25a1 1 0 01-1.415 0l-3.25-3.25a1 1 0 111.415-1.414l2.543 2.543 6.543-6.543a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      )}
    </button>
  );
}

export default function BracketMatch({
  match,
  accent = "winners",
  onSelectWinner,
  swapMode = false,
  swappable = false,
  swapSelectedId = null,
  onSwapSelect,
}: BracketMatchProps) {
  const { teamA, teamB, winner, isEmpty } = match;
  const isDecided = Boolean(winner);
  const canPick = Boolean(teamA && teamB && !isEmpty && onSelectWinner) && !swapMode;
  const canSwap = swapMode && swappable;

  function pick(teamId: string) {
    if (!onSelectWinner) return;
    onSelectWinner(match.id, match.winner?.id === teamId ? null : teamId);
  }

  function rowClick(slot: Slot) {
    if (!slot) return;
    if (canSwap) {
      onSwapSelect?.(slot.id);
    } else {
      pick(slot.id);
    }
  }

  return (
    <div
      style={{ width: MATCH_WIDTH, height: MATCH_HEIGHT }}
      className={["flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm", isEmpty ? "opacity-40" : "", accentRing[accent]].join(
        " "
      )}
    >
      <TeamRow
        slot={teamA}
        isWinner={isDecided && winner?.id === teamA?.id}
        isDecided={isDecided}
        isBye={match.isBye}
        clickable={canSwap ? Boolean(teamA) : canPick}
        highlighted={canSwap && Boolean(teamA) && teamA?.id === swapSelectedId}
        onClick={() => rowClick(teamA)}
      />
      <div className="h-px w-full bg-slate-100" />
      <TeamRow
        slot={teamB}
        isWinner={isDecided && winner?.id === teamB?.id}
        isDecided={isDecided}
        isBye={match.isBye}
        clickable={canSwap ? Boolean(teamB) : canPick}
        highlighted={canSwap && Boolean(teamB) && teamB?.id === swapSelectedId}
        onClick={() => rowClick(teamB)}
      />
    </div>
  );
}
