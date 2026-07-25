export type BracketSize = 4 | 8 | 16 | 32 | 64;

export type TournamentFormat = "single" | "double";

export interface Team {
  id: string;
  name: string;
  seed: number;
}

export type BracketSection = "winners" | "losers" | "grandfinal";

/**
 * A slot that will eventually hold a team.
 * - Team: the occupant is known.
 * - null: this slot will permanently have no team (a structural bye-through).
 * - undefined: the occupant isn't known yet because an earlier match hasn't been decided.
 */
export type Slot = Team | null | undefined;

export interface Match {
  id: string;
  section: BracketSection;
  round: number;
  matchIndex: number;
  teamA: Slot;
  teamB: Slot;
  winner: Slot;
  loser: Slot;
  /** Exactly one of teamA/teamB is present, so that team auto-advances without playing. */
  isBye: boolean;
  /** Neither team will ever occupy this match (both slots were byes upstream) — a placeholder. */
  isEmpty: boolean;
}

export interface BracketRoundData {
  section: BracketSection;
  round: number;
  label: string;
  matches: Match[];
}

export interface BracketData {
  format: TournamentFormat;
  size: BracketSize;
  winnersRounds: BracketRoundData[];
  losersRounds: BracketRoundData[];
  /** 1 match normally, 2 if the losers-bracket finalist forces a reset. Empty for single elimination. */
  grandFinal: Match[];
  champion: Team | null;
  isComplete: boolean;
}

/** Maps a match id to the id of the team the user picked as winner of that match. */
export type PickMap = Record<string, string>;

export interface TournamentState {
  tournamentName: string;
  size: BracketSize;
  format: TournamentFormat;
  teamNames: string[];
  teams: Team[];
  picks: PickMap;
  /** true once "Generér bracket" has been pressed and teams/seeds are locked in. */
  isGenerated: boolean;
}
