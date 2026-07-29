import type { BracketSize, Group, GroupMatch, GroupScoreMap, GroupStanding, Team } from "./types";

const VALID_KNOCKOUT_SIZES: BracketSize[] = [4, 8, 16, 32, 64];

export function toBracketSize(n: number): BracketSize | null {
  return (VALID_KNOCKOUT_SIZES as number[]).includes(n) ? (n as BracketSize) : null;
}

/** Distributes seeded teams into `groupCount` groups using snake ("pot") order, so strong seeds spread out evenly. */
function distributeIntoGroups(teams: Team[], groupCount: number): Team[][] {
  const groups: Team[][] = Array.from({ length: groupCount }, () => []);
  const sorted = [...teams].sort((a, b) => a.seed - b.seed);
  sorted.forEach((team, i) => {
    const round = Math.floor(i / groupCount);
    const posInRound = i % groupCount;
    const groupIndex = round % 2 === 0 ? posInRound : groupCount - 1 - posInRound;
    groups[groupIndex].push(team);
  });
  return groups;
}

/** All-play-all pairings within a group. */
function roundRobinMatches(groupIndex: number, teams: Team[]): GroupMatch[] {
  const matches: GroupMatch[] = [];
  for (let i = 0; i < teams.length; i++) {
    for (let j = i + 1; j < teams.length; j++) {
      matches.push({
        id: `group${groupIndex}-m${matches.length}`,
        groupIndex,
        teamA: teams[i],
        teamB: teams[j],
      });
    }
  }
  return matches;
}

const GROUP_NAMES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function buildGroups(teams: Team[], groupCount: number): Group[] {
  const buckets = distributeIntoGroups(teams, groupCount);
  return buckets.map((groupTeams, index) => ({
    index,
    name: `Gruppe ${GROUP_NAMES[index] ?? index + 1}`,
    teams: groupTeams,
    matches: roundRobinMatches(index, groupTeams),
  }));
}

function isScoreComplete(score: GroupScoreMap[string] | undefined): score is [number, number] {
  return score !== undefined && score[0] !== null && score[1] !== null;
}

export function isGroupStageComplete(groups: Group[], scores: GroupScoreMap): boolean {
  return groups.every((g) => g.matches.every((m) => isScoreComplete(scores[m.id])));
}

export function computeStandings(group: Group, scores: GroupScoreMap): GroupStanding[] {
  const table = new Map<string, GroupStanding>(
    group.teams.map((team) => [
      team.id,
      { team, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, goalDiff: 0, points: 0 },
    ])
  );

  for (const match of group.matches) {
    const score = scores[match.id];
    if (!isScoreComplete(score)) continue;
    const [scoreA, scoreB] = score;
    const rowA = table.get(match.teamA.id)!;
    const rowB = table.get(match.teamB.id)!;

    rowA.played++;
    rowB.played++;
    rowA.goalsFor += scoreA;
    rowA.goalsAgainst += scoreB;
    rowB.goalsFor += scoreB;
    rowB.goalsAgainst += scoreA;

    if (scoreA > scoreB) {
      rowA.wins++;
      rowA.points += 3;
      rowB.losses++;
    } else if (scoreB > scoreA) {
      rowB.wins++;
      rowB.points += 3;
      rowA.losses++;
    } else {
      rowA.draws++;
      rowB.draws++;
      rowA.points++;
      rowB.points++;
    }
  }

  const standings = Array.from(table.values());
  standings.forEach((row) => {
    row.goalDiff = row.goalsFor - row.goalsAgainst;
  });

  return standings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.team.seed - b.team.seed;
  });
}

/**
 * Seeds the qualified teams into a fresh 1..N seed order for the knockout bracket.
 * Teams are listed tier by tier (all group winners, then all runners-up, ...) in
 * group order. Single-elimination seeding always pairs seed k against seed
 * (N+1-k) in round 1, i.e. tier t against tier (T-1-t) and group g against
 * group (G-1-g) — and since a valid group count is always a power of two
 * (so g never equals G-1-g), this guarantees no group meets itself in round 1.
 */
export function qualifyTeams(groups: Group[], scores: GroupScoreMap, advancePerGroup: number): Team[] {
  const standingsByGroup = groups.map((g) => computeStandings(g, scores));
  const groupCount = groups.length;
  const qualifiers: Team[] = [];

  for (let tier = 0; tier < advancePerGroup; tier++) {
    for (let g = 0; g < groupCount; g++) {
      qualifiers.push(standingsByGroup[g][tier].team);
    }
  }

  return qualifiers.map((team, i) => ({ ...team, seed: i + 1 }));
}
