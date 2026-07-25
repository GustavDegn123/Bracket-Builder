import type { BracketRoundData } from "./types";

export const MATCH_WIDTH = 240;
export const MATCH_HEIGHT = 84;
export const COLUMN_GAP = 56;
export const ROUND_HEADER_HEIGHT = 32;

export interface MatchPosition {
  x: number;
  y: number;
}

export interface ConnectorLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface SectionLayout {
  width: number;
  height: number;
  positions: Map<string, MatchPosition>;
  connectors: ConnectorLine[];
}

/**
 * Computes absolute pixel positions for every match in a section (winners or
 * losers bracket) plus the connector lines between rounds. Each round's
 * matches are centered within an equal-height slot of a fixed-height column
 * (the classic bracket alignment trick), so a round's connector to the next
 * round is either a straight 1:1 line (a "feed" round, same match count) or
 * a paired elbow joining two matches into one (a "consolidation" round,
 * where the match count halves).
 */
export function computeSectionLayout(rounds: BracketRoundData[]): SectionLayout {
  const positions = new Map<string, MatchPosition>();
  if (rounds.length === 0) {
    return { width: 0, height: 0, positions, connectors: [] };
  }

  const totalHeight = rounds[0].matches.length * MATCH_HEIGHT;
  const width = rounds.length * MATCH_WIDTH + (rounds.length - 1) * COLUMN_GAP;

  rounds.forEach((round, r) => {
    const n = round.matches.length;
    const slotHeight = totalHeight / n;
    const x = r * (MATCH_WIDTH + COLUMN_GAP);
    round.matches.forEach((match, i) => {
      const centerY = slotHeight * i + slotHeight / 2;
      positions.set(match.id, { x, y: centerY - MATCH_HEIGHT / 2 });
    });
  });

  const connectors: ConnectorLine[] = [];
  for (let r = 0; r < rounds.length - 1; r++) {
    const current = rounds[r].matches;
    const next = rounds[r + 1].matches;
    const nCur = current.length;
    const nNext = next.length;

    if (nNext * 2 === nCur) {
      // Consolidation round: pairs of matches feed into a single next-round match.
      for (let k = 0; k < nNext; k++) {
        const posA = positions.get(current[2 * k].id)!;
        const posB = positions.get(current[2 * k + 1].id)!;
        const posNext = positions.get(next[k].id)!;
        const y1 = posA.y + MATCH_HEIGHT / 2;
        const y2 = posB.y + MATCH_HEIGHT / 2;
        const x0 = posA.x + MATCH_WIDTH;
        const midX = x0 + COLUMN_GAP / 2;
        const yMid = (y1 + y2) / 2;
        connectors.push({ x1: x0, y1, x2: midX, y2: y1 });
        connectors.push({ x1: x0, y1: y2, x2: midX, y2 });
        connectors.push({ x1: midX, y1, x2: midX, y2 });
        connectors.push({ x1: midX, y1: yMid, x2: posNext.x, y2: yMid });
      }
    } else if (nNext === nCur) {
      // Feed round: each match's winner slots straight into the same-index next match.
      for (let k = 0; k < nCur; k++) {
        const posA = positions.get(current[k].id)!;
        const posNext = positions.get(next[k].id)!;
        const y = posA.y + MATCH_HEIGHT / 2;
        connectors.push({ x1: posA.x + MATCH_WIDTH, y1: y, x2: posNext.x, y2: y });
      }
    }
  }

  return { width, height: totalHeight, positions, connectors };
}
