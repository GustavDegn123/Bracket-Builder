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

export interface GroupMatch {
  id: string;
  groupIndex: number;
  teamA: Team;
  teamB: Team;
}

export interface Group {
  index: number;
  name: string;
  teams: Team[];
  matches: GroupMatch[];
}

export interface GroupStanding {
  team: Team;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
}

/** Maps a group match id to the [teamA score, teamB score] entered for it. Either side may still be null while being typed. */
export type GroupScoreMap = Record<string, [number | null, number | null]>;

export interface TournamentState {
  tournamentName: string;
  size: BracketSize;
  format: TournamentFormat;
  teamNames: string[];
  teams: Team[];
  picks: PickMap;
  /** true once "Generér bracket" has been pressed and teams/seeds are locked in. */
  isGenerated: boolean;
  /** Whether a group stage precedes the knockout bracket. */
  hasGroupStage: boolean;
  groupCount: number;
  advancePerGroup: number;
  groupScores: GroupScoreMap;
  /** true once the group stage is finished and qualifiers have been seeded into the knockout bracket. */
  groupStageLocked: boolean;
  /** The seeded teams that actually enter the knockout bracket (== teams when there's no group stage). */
  knockoutTeams: Team[];
  /** true once this tournament's result has been saved to the Supabase history table. */
  historySaved: boolean;
  /** Slug of the live spectator session for this tournament, once "Start live" has been pressed. */
  liveSlug: string | null;
}

export type SignupSessionStatus = "open" | "closed";
export type SignupEntryStatus = "pending" | "approved";

export interface SignupSession {
  id: string;
  slug: string;
  name: string;
  status: SignupSessionStatus;
  created_at: string;
}

export interface SignupEntry {
  id: string;
  session_id: string;
  team_name: string;
  participants: string | null;
  submitted_by: string;
  status: SignupEntryStatus;
  created_at: string;
}
