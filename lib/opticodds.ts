export const OPTICODDS_KEY =
  process.env.OPTICODDS_API_KEY ?? "c6a28895-1d64-48ae-b61c-d0fc07a19913";

export const BASE_URL = "https://api.opticodds.com/api/v3";

export const DFS_BOOKS = [
  { key: "prizepicks",               label: "PrizePicks" },
  { key: "underdog_fantasy_2_pick_", label: "Underdog"   },
  { key: "betr_picks",               label: "Betr"       },
  { key: "dabble_3_or_5_pick_",      label: "Dabble"     },
  { key: "draftkings_pick_6_",       label: "DK Pick 6"  },
] as const;

export type DfsBookKey = typeof DFS_BOOKS[number]["key"];

/**
 * Sharp books used for consensus, in priority order.
 * weight = 1.0  → primary (main-line books)
 * weight = 0.85 → secondary (still reliable but slightly less liquid)
 *
 * When a book only has an ALT line (is_main: false) for a given DFS line,
 * its contribution to the consensus is further multiplied by ALT_LINE_WEIGHT.
 */
export const SHARP_BOOKS = [
  { key: "fanduel",    label: "FanDuel",    weight: 1.00 },
  { key: "draftkings", label: "DraftKings", weight: 1.00 },
  { key: "fanatics",   label: "Fanatics",   weight: 0.95 },
  { key: "hard_rock",  label: "Hard Rock",  weight: 0.95 },
  { key: "betmgm",     label: "BetMGM",     weight: 0.95 },
  { key: "caesars",    label: "Caesars",    weight: 0.95 },
  { key: "betrivers",  label: "BetRivers",  weight: 0.95 },
] as const;

export type SharpBookKey = typeof SHARP_BOOKS[number]["key"];

/** Alt-line entries get this additional weight multiplier vs main-line entries. */
export const ALT_LINE_WEIGHT = 0.75;

// ── types ────────────────────────────────────────────────────────────────────

export interface RawOdd {
  id:                   string;
  sportsbook:           string;
  market:               string;
  market_id:            string;
  name:                 string;
  price:                number;   // American odds
  points:               number;   // the line
  selection:            string;   // player name
  normalized_selection: string;
  selection_line:       string;   // "over" | "under"
  is_main:              boolean;
  player_id:            string | null;
  grouping_key:         string;
  timestamp:            number;
}

export interface Fixture {
  id:                string;
  start_date:        string;
  status:            string;
  home_team_display: string;
  away_team_display: string;
  odds:              RawOdd[];
}

export interface SharpBookOdds {
  bookKey:    string;
  bookLabel:  string;
  overOdds:   number | null;
  underOdds:  number | null;
  isMain:     boolean;
  /** Line these odds are actually at — may differ from the Betr line (fallback) */
  actualLine: number | null;
  /** True if actualLine matches the Betr line exactly */
  exactMatch: boolean;
}

export interface DfsProp {
  fixtureId:    string;
  gameTime:     string;
  homeTeam:     string;
  awayTeam:     string;
  player:       string;
  playerId:     string;
  market:       string;
  marketLabel:  string;
  line:         number;
  overOdds:     number | null;
  underOdds:    number | null;
  book:         string;
  bookLabel:    string;
}

/** A single boosted Betr alt line with sharp comparison. */
export interface BoostProp {
  fixtureId:     string;
  gameTime:      string;
  homeTeam:      string;
  awayTeam:      string;
  player:        string;
  playerId:      string;
  market:        string;
  marketLabel:   string;
  line:          number;
  betrOdds:      number;           // e.g. 235 (always positive for boosted overs)
  betrImplied:   number;           // raw implied prob from Betr's odds
  consensusProb: number | null;    // weighted sharp consensus for the over
  edge:          number | null;    // consensusProb - betrImplied
  sharpBooks:     SharpBookOdds[];  // per-book odds (exact or fallback)
  sharpBookCount: number;           // # books with exact line match (used in consensus)
  sharpMainLine:  number | null;    // consensus main line from sharp books (may differ from Betr line)
}

export interface OptimizedProp extends DfsProp {
  consensusOverProb:  number | null;  // weighted no-vig consensus
  consensusUnderProb: number | null;
  sharpLine:          number | null;  // main sharp line (may differ from DFS line)
  overEdge:           number | null;  // consensusOverProb - dfsImplied(over)
  underEdge:          number | null;
  bestSide:           "over" | "under" | null;
  bestEdge:           number | null;
  sharpBooks:         SharpBookOdds[]; // per-book odds at the DFS line
  sharpBookCount:     number;          // # books contributing to consensus
}

// ── math helpers ──────────────────────────────────────────────────────────────

export function americanToImplied(odds: number): number {
  if (odds > 0) return 100 / (odds + 100);
  return Math.abs(odds) / (Math.abs(odds) + 100);
}

export function noVigProbs(
  overOdds: number,
  underOdds: number
): { over: number; under: number } {
  const rawOver  = americanToImplied(overOdds);
  const rawUnder = americanToImplied(underOdds);
  const total    = rawOver + rawUnder;
  return { over: rawOver / total, under: rawUnder / total };
}

/**
 * Compute weighted consensus no-vig probability from multiple books.
 * Each book entry may have a weight; only books with BOTH sides contribute.
 */
export function weightedConsensus(
  entries: Array<{ overOdds: number; underOdds: number; weight: number }>
): { over: number; under: number } | null {
  let totalWeight = 0;
  let sumOver     = 0;
  let sumUnder    = 0;

  for (const { overOdds, underOdds, weight } of entries) {
    const { over, under } = noVigProbs(overOdds, underOdds);
    sumOver     += over  * weight;
    sumUnder    += under * weight;
    totalWeight += weight;
  }

  if (totalWeight === 0) return null;
  return { over: sumOver / totalWeight, under: sumUnder / totalWeight };
}

/**
 * Consensus for ONE specific side (over) allowing books that only have
 * one side of the market.
 *
 * - Books with BOTH sides → clean no-vig probability (most accurate)
 * - Books with ONLY the target side → raw implied ÷ 1.05 (rough vig removal)
 *
 * Returns null if no books have data.
 */
export function weightedOneSidedConsensus(
  entries: Array<{
    overOdds:   number;
    underOdds:  number | null; // null = book only offered this side
    weight:     number;
  }>
): number | null {
  let totalWeight = 0;
  let sumProb     = 0;

  for (const { overOdds, underOdds, weight } of entries) {
    let prob: number;
    if (underOdds != null) {
      // Both sides available — full no-vig
      prob = noVigProbs(overOdds, underOdds).over;
    } else {
      // One side only — discount raw implied by assumed ~5% vig
      prob = americanToImplied(overOdds) / 1.05;
      // Clamp to [0, 1]
      prob = Math.min(Math.max(prob, 0), 1);
    }
    sumProb     += prob * weight;
    totalWeight += weight;
  }

  return totalWeight === 0 ? null : sumProb / totalWeight;
}

/**
 * Market equivalency map for MLB.
 * Key = DFS market_id. Value = array of sharp market_ids that are equivalent
 * at the same line (in addition to the exact match).
 *
 * These are only valid at specific lines — the route validates this before using them.
 */
export const MARKET_EQUIVALENTS: Record<string, Array<{ market: string; lineCondition?: (line: number) => boolean }>> = {
  // player_bases 0.5 over = player_hits 0.5 over (1+ base = 1+ hit in MLB)
  player_bases: [
    { market: "player_hits", lineCondition: (l) => l === 0.5 },
  ],
  // player_hits 0.5 over = player_bases 0.5 over (same logic reversed)
  player_hits: [
    { market: "player_bases", lineCondition: (l) => l === 0.5 },
  ],
  // player_batting_strikeouts = player_strikeouts (DFS apps call it differently)
  player_batting_strikeouts: [
    { market: "player_strikeouts" },
  ],
  player_strikeouts: [
    { market: "player_batting_strikeouts" },
  ],
  // player_batting_walks = player_walks
  player_batting_walks: [
    { market: "player_walks" },
  ],
  player_walks: [
    { market: "player_batting_walks" },
  ],
};

export function marketLabel(market_id: string): string {
  return market_id
    .replace(/^player_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// ── API helpers ───────────────────────────────────────────────────────────────

/** Fetch fixtures that have odds for a given sportsbook. */
export async function fetchFixturesWithOdds(
  sportsbook: string,
  sport = "baseball",
  league = "mlb"
): Promise<Fixture[]> {
  const url =
    `${BASE_URL}/fixtures` +
    `?sport=${sport}&league=${league}` +
    `&sportsbook=${sportsbook}` +
    `&has_odds=true` +
    `&key=${OPTICODDS_KEY}`;

  const res = await fetch(url, { next: { revalidate: 120 } });
  if (!res.ok) throw new Error(`OpticOdds fixtures ${res.status}`);
  const json = await res.json();
  return (json?.data ?? []) as Fixture[];
}

/** Fetch all odds for one fixture from one sportsbook. */
export async function fetchFixtureOdds(
  fixtureId: string,
  sportsbook: string
): Promise<RawOdd[]> {
  const url =
    `${BASE_URL}/fixtures/odds` +
    `?fixture_id=${fixtureId}` +
    `&sportsbook=${sportsbook}` +
    `&key=${OPTICODDS_KEY}`;

  const res = await fetch(url, { next: { revalidate: 60 } });
  if (!res.ok) return [];
  const json = await res.json();
  return (json?.data?.[0]?.odds ?? []) as RawOdd[];
}
