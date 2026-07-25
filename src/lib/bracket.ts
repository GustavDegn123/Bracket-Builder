import type {
  BracketData,
  BracketRoundData,
  BracketSection,
  BracketSize,
  Match,
  PickMap,
  Slot,
  Team,
  TournamentFormat,
} from "./types";

/**
 * Standard tournament seed order for a bracket of size n (power of two).
 * Produces the slot order so that, once padded with byes, the strongest
 * remaining seeds meet the latest and byes land on the top seeds first.
 * e.g. seedOrder(8) => [1, 8, 4, 5, 2, 7, 3, 6]
 */
export function seedOrder(n: number): number[] {
  if (n === 1) return [1];
  const prev = seedOrder(n / 2);
  const out: number[] = [];
  for (const s of prev) {
    out.push(s, n + 1 - s);
  }
  return out;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Builds Team objects (with deterministic ids and seed order) from entered names. */
export function createTeams(names: string[], randomizeSeeding: boolean): Team[] {
  const trimmed = names.map((n) => n.trim()).filter((n) => n.length > 0);
  const ordered = randomizeSeeding ? shuffle(trimmed) : trimmed;
  return ordered.map((name, i) => ({ id: `team-${i}`, name, seed: i + 1 }));
}

/** Places teams into bracket slots of the given size, in standard seed order. Extra slots are permanent byes (null). */
function assignSlots(teams: Team[], size: BracketSize): Slot[] {
  const order = seedOrder(size);
  const bySeed = new Map(teams.map((t) => [t.seed, t]));
  return order.map((seed) => bySeed.get(seed) ?? null);
}

function winnersRoundLabel(matchesInRound: number, isFinalRound: boolean): string {
  if (isFinalRound || matchesInRound === 1) return "Final";
  if (matchesInRound === 2) return "Semifinal";
  if (matchesInRound === 4) return "Quarterfinal";
  return `Round of ${matchesInRound * 2}`;
}

function losersRoundLabel(round: number, isFinalRound: boolean): string {
  return isFinalRound ? "Losers Final" : `Losers Round ${round}`;
}

function makeMatch(teamA: Slot, teamB: Slot, section: BracketSection, round: number, matchIndex: number, picks: PickMap): Match {
  const id = `${section}-r${round}-m${matchIndex}`;

  // At least one feeder match hasn't been decided yet — this match can't be resolved either way.
  if (teamA === undefined || teamB === undefined) {
    return {
      id,
      section,
      round,
      matchIndex,
      teamA: teamA === null ? null : teamA,
      teamB: teamB === null ? null : teamB,
      winner: undefined,
      loser: undefined,
      isBye: false,
      isEmpty: false,
    };
  }

  if (teamA && !teamB) {
    return { id, section, round, matchIndex, teamA, teamB: null, winner: teamA, loser: null, isBye: true, isEmpty: false };
  }
  if (!teamA && teamB) {
    return { id, section, round, matchIndex, teamA: null, teamB, winner: teamB, loser: null, isBye: true, isEmpty: false };
  }
  if (!teamA && !teamB) {
    return { id, section, round, matchIndex, teamA: null, teamB: null, winner: null, loser: null, isBye: false, isEmpty: true };
  }

  // Both slots are real teams from here on (the branches above handled null/undefined).
  const a = teamA as Team;
  const b = teamB as Team;
  const pick = picks[id];
  if (pick === a.id) {
    return { id, section, round, matchIndex, teamA: a, teamB: b, winner: a, loser: b, isBye: false, isEmpty: false };
  }
  if (pick === b.id) {
    return { id, section, round, matchIndex, teamA: a, teamB: b, winner: b, loser: a, isBye: false, isEmpty: false };
  }
  // Both real teams are set, awaiting the user's pick.
  return { id, section, round, matchIndex, teamA, teamB, winner: undefined, loser: undefined, isBye: false, isEmpty: false };
}

/** Pairs up consecutive slots (0&1, 2&3, ...) into matches for one round. */
function pairAdjacent(slots: Slot[], section: BracketSection, round: number, picks: PickMap): Match[] {
  const matches: Match[] = [];
  for (let i = 0; i < slots.length; i += 2) {
    matches.push(makeMatch(slots[i], slots[i + 1], section, round, i / 2, picks));
  }
  return matches;
}

/** Pairs slot a[i] against slot b[i] for every i, into matches for one round. */
function pairZipped(a: Slot[], b: Slot[], section: BracketSection, round: number, picks: PickMap): Match[] {
  const matches: Match[] = [];
  for (let i = 0; i < a.length; i++) {
    matches.push(makeMatch(a[i], b[i], section, round, i, picks));
  }
  return matches;
}

interface WinnersResult {
  rounds: BracketRoundData[];
  champion: Slot;
  /** losersFeed[r] = the losers produced by winners round r+1 (0-indexed). */
  losersFeed: Slot[][];
}

function buildWinnersBracket(slots: Slot[], picks: PickMap): WinnersResult {
  const totalRounds = Math.log2(slots.length);
  const rounds: BracketRoundData[] = [];
  const losersFeed: Slot[][] = [];
  let current = slots;

  for (let round = 1; round <= totalRounds; round++) {
    const matches = pairAdjacent(current, "winners", round, picks);
    rounds.push({
      section: "winners",
      round,
      label: winnersRoundLabel(matches.length, round === totalRounds),
      matches,
    });
    losersFeed.push(matches.map((m) => m.loser));
    current = matches.map((m) => m.winner);
  }

  return { rounds, champion: current[0], losersFeed };
}

interface LosersResult {
  rounds: BracketRoundData[];
  champion: Slot;
}

function buildLosersBracket(losersFeed: Slot[][], picks: PickMap): LosersResult {
  const totalWinnersRounds = losersFeed.length;
  if (totalWinnersRounds < 2) {
    return { rounds: [], champion: null };
  }

  const rounds: BracketRoundData[] = [];
  let current = losersFeed[0];
  let round = 1;

  for (let wbRound = 2; wbRound <= totalWinnersRounds; wbRound++) {
    // Consolidation round: survivors of the losers bracket play each other.
    const consolidation = pairAdjacent(current, "losers", round, picks);
    rounds.push({ section: "losers", round, label: losersRoundLabel(round, false), matches: consolidation });
    current = consolidation.map((m) => m.winner);
    round++;

    // Feed round: survivors face the losers freshly dropped from this winners round.
    const incoming = losersFeed[wbRound - 1];
    const feed = pairZipped(current, incoming, "losers", round, picks);
    const isLosersFinal = wbRound === totalWinnersRounds;
    rounds.push({ section: "losers", round, label: losersRoundLabel(round, isLosersFinal), matches: feed });
    current = feed.map((m) => m.winner);
    round++;
  }

  return { rounds, champion: current[0] };
}

function buildGrandFinal(wbChampion: Slot, lbChampion: Slot, picks: PickMap): { matches: Match[]; champion: Slot } {
  const game1 = makeMatch(wbChampion, lbChampion, "grandfinal", 1, 0, picks);

  if (!game1.winner) {
    return { matches: [game1], champion: game1.winner };
  }
  if (wbChampion && game1.winner.id === wbChampion.id) {
    return { matches: [game1], champion: game1.winner };
  }

  // The losers-bracket champion won game 1: a reset match decides the title.
  const game2 = makeMatch(wbChampion, lbChampion, "grandfinal", 2, 0, picks);
  return { matches: [game1, game2], champion: game2.winner };
}

/**
 * Pure function: takes the entered teams, bracket size and format, and the
 * winners picked so far, and returns the full bracket structure. Calling it
 * again with an updated pick map deterministically recomputes every round
 * that depends on it — there is no hidden mutable bracket state.
 */
export function generateBracket(teams: Team[], size: BracketSize, format: TournamentFormat, picks: PickMap): BracketData {
  const slots = assignSlots(teams, size);
  const { rounds: winnersRounds, champion: wbChampion, losersFeed } = buildWinnersBracket(slots, picks);

  if (format === "single") {
    return {
      format,
      size,
      winnersRounds,
      losersRounds: [],
      grandFinal: [],
      champion: wbChampion ?? null,
      isComplete: Boolean(wbChampion),
    };
  }

  const { rounds: losersRounds, champion: lbChampion } = buildLosersBracket(losersFeed, picks);
  const { matches: grandFinal, champion } = buildGrandFinal(wbChampion, lbChampion, picks);

  return {
    format,
    size,
    winnersRounds,
    losersRounds,
    grandFinal,
    champion: champion ?? null,
    isComplete: Boolean(champion),
  };
}
