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
 * A single slip-type variant for a DFS book.
 * - apiKey:    the OpticOdds sportsbook key to fetch odds from
 * - breakEven: per-pick probability needed to break even on this slip type.
 *              null = use the actual implied probability from the API odds directly.
 *              Non-null = mathematical override (used when pick count changes the payout
 *              but the API still returns per-pick odds at a fixed rate, e.g. PrizePicks).
 */
export interface SlipType {
  key:       string;
  label:     string;
  apiKey:    string;
  breakEven: number | null;
}


/**
 * Per-book slip type variants.
 * Key = DFS_BOOKS key, value = ordered slip options.
 *
 * PrizePicks Power Play payouts: 2→3x, 3→5x, 4→10x, 5→20x, 6→40x
 * (all fetched from the same `prizepicks` API key; break-even differs by pick count)
 */
export const BOOK_SLIP_TYPES: Record<string, SlipType[]> = {
  prizepicks: [
    { key: "pp_2p",   label: "2 Pick Power (57.6%)",   apiKey: "prizepicks",                   breakEven: 0.576 },
    { key: "pp_3p",   label: "3 Pick Power (55.0%)",   apiKey: "prizepicks",                   breakEven: 0.550 },
    { key: "pp_4p",   label: "4 Pick Power (56.1%)",   apiKey: "prizepicks",                   breakEven: 0.561 },
    { key: "pp_4f",   label: "4 Pick Flex (55.0%)",    apiKey: "prizepicks",                   breakEven: 0.550 },
    { key: "pp_5p",   label: "5 Pick Power (55.0%)",   apiKey: "prizepicks",                   breakEven: 0.550 },
    { key: "pp_6p",   label: "6 Pick Power (54.8%)",   apiKey: "prizepicks",                   breakEven: 0.548 },
    { key: "pp_flex", label: "5/6 Pick Flex (54.3%)",  apiKey: "prizepicks_5_or_6_pick_flex_", breakEven: 0.543 },
  ],
  underdog_fantasy_2_pick_: [
    { key: "ud_2ni",  label: "2 Pick Non-Insured (53.5%)", apiKey: "underdog_fantasy_2_pick_", breakEven: 0.535 },
    { key: "ud_3i",   label: "3 Pick Insured (55.4%)",     apiKey: "underdog_fantasy_2_pick_", breakEven: 0.554 },
    { key: "ud_3ni",  label: "3 Pick Non-Insured (53.7%)", apiKey: "underdog_fantasy_2_pick_", breakEven: 0.537 },
    { key: "ud_4i",   label: "4 Pick Insured (55.0%)",     apiKey: "underdog_fantasy_2_pick_", breakEven: 0.550 },
    { key: "ud_4ni",  label: "4 Pick Non-Insured (56.1%)", apiKey: "underdog_fantasy_2_pick_", breakEven: 0.561 },
    { key: "ud_5i",   label: "5 Pick Insured (54.8%)",     apiKey: "underdog_fantasy_2_pick_", breakEven: 0.548 },
    { key: "ud_5ni",  label: "5 Pick Non-Insured (55.0%)", apiKey: "underdog_fantasy_2_pick_", breakEven: 0.550 },
    { key: "ud_6i",   label: "6 Pick Insured (53.7%)",     apiKey: "underdog_fantasy_2_pick_", breakEven: 0.537 },
    { key: "ud_7i",   label: "7 Pick Insured (56.1%)",     apiKey: "underdog_fantasy_2_pick_", breakEven: 0.561 },
    { key: "ud_8i",   label: "8 Pick Insured (56.3%)",     apiKey: "underdog_fantasy_2_pick_", breakEven: 0.563 },
  ],
  betr_picks: [
    { key: "bt_2ni",  label: "2 Pick Non-Insured (57.8%)", apiKey: "betr_picks", breakEven: 0.578 },
    { key: "bt_3i",   label: "3 Pick Insured (57.7%)",     apiKey: "betr_picks", breakEven: 0.577 },
    { key: "bt_3ni",  label: "3 Pick Non-Insured (55.0%)", apiKey: "betr_picks", breakEven: 0.550 },
    { key: "bt_4i",   label: "4 Pick Insured (55.0%)",     apiKey: "betr_picks", breakEven: 0.550 },
    { key: "bt_4ni",  label: "4 Pick Non-Insured (56.3%)", apiKey: "betr_picks", breakEven: 0.563 },
    { key: "bt_5i",   label: "5 Pick Insured (54.3%)",     apiKey: "betr_picks", breakEven: 0.543 },
    { key: "bt_5ni",  label: "5 Pick Non-Insured (55.0%)", apiKey: "betr_picks", breakEven: 0.550 },
    { key: "bt_6i",   label: "6 Pick Insured (54.6%)",     apiKey: "betr_picks", breakEven: 0.546 },
    { key: "bt_6ni",  label: "6 Pick Non-Insured (55.4%)", apiKey: "betr_picks", breakEven: 0.554 },
    { key: "bt_7i",   label: "7 Pick Insured (55.3%)",     apiKey: "betr_picks", breakEven: 0.553 },
    { key: "bt_7ni",  label: "7 Pick Non-Insured (57.3%)", apiKey: "betr_picks", breakEven: 0.573 },
    { key: "bt_8i",   label: "8 Pick Insured (54.4%)",     apiKey: "betr_picks", breakEven: 0.544 },
    { key: "bt_8ni",  label: "8 Pick Non-Insured (56.3%)", apiKey: "betr_picks", breakEven: 0.563 },
  ],
  dabble_3_or_5_pick_: [
    { key: "dab_2ni",  label: "2 Pick Non-Insured (57.6%)", apiKey: "dabble_3_or_5_pick_", breakEven: 0.576 },
    { key: "dab_3i",   label: "3 Pick Insured (59.0%)",     apiKey: "dabble_3_or_5_pick_", breakEven: 0.590 },
    { key: "dab_3ni",  label: "3 Pick Non-Insured (55.0%)", apiKey: "dabble_3_or_5_pick_", breakEven: 0.550 },
    { key: "dab_4i",   label: "4 Pick Insured (56.9%)",     apiKey: "dabble_3_or_5_pick_", breakEven: 0.569 },
    { key: "dab_4ni",  label: "4 Pick Non-Insured (56.1%)", apiKey: "dabble_3_or_5_pick_", breakEven: 0.561 },
    { key: "dab_5i",   label: "5 Pick Insured (55.8%)",     apiKey: "dabble_3_or_5_pick_", breakEven: 0.558 },
    { key: "dab_5ni",  label: "5 Pick Non-Insured (54.8%)", apiKey: "dabble_3_or_5_pick_", breakEven: 0.548 },
    { key: "dab_6i",   label: "6 Pick Insured (55.0%)",     apiKey: "dabble_3_or_5_pick_", breakEven: 0.550 },
    { key: "dab_6ni",  label: "6 Pick Non-Insured (55.4%)", apiKey: "dabble_3_or_5_pick_", breakEven: 0.554 },
    { key: "dab_7i",   label: "7 Pick Insured (56.3%)",     apiKey: "dabble_3_or_5_pick_", breakEven: 0.563 },
    { key: "dab_7ni",  label: "7 Pick Non-Insured (55.8%)", apiKey: "dabble_3_or_5_pick_", breakEven: 0.558 },
    { key: "dab_8i",   label: "8 Pick Insured (56.5%)",     apiKey: "dabble_3_or_5_pick_", breakEven: 0.565 },
    { key: "dab_8ni",  label: "8 Pick Non-Insured (56.3%)", apiKey: "dabble_3_or_5_pick_", breakEven: 0.563 },
  ],
  draftkings_pick_6_: [
    { key: "dk_2",  label: "Pick 2", apiKey: "draftkings_pick_2_",             breakEven: null },
    { key: "dk_3",  label: "Pick 3", apiKey: "draftkings_pick_3_",             breakEven: null },
    { key: "dk_6",  label: "Pick 6", apiKey: "draftkings_pick_6_",             breakEven: null },
    { key: "dk_6m", label: "Pick 6 ×", apiKey: "draftkings_pick_6_multipliers_", breakEven: null },
  ],
};

/**
 * Flat lookup: apiKey → { label, bookLabel } for route validation.
 * Multiple slip types can share the same apiKey (e.g. all PrizePicks pick counts).
 */
export const SLIP_KEY_INFO: Record<string, { label: string; bookLabel: string }> = (() => {
  const out: Record<string, { label: string; bookLabel: string }> = {};
  for (const book of DFS_BOOKS) {
    const slips = BOOK_SLIP_TYPES[book.key] ?? [];
    for (const slip of slips) {
      if (!out[slip.apiKey]) {
        out[slip.apiKey] = { label: book.label, bookLabel: book.label };
      }
    }
  }
  return out;
})();

/**
 * Sharp books used for consensus, in priority order.
 * weight = 1.0  → primary (main-line books)
 * weight = 0.85 → secondary (still reliable but slightly less liquid)
 *
 * When a book only has an ALT line (is_main: false) for a given DFS line,
 * its contribution to the consensus is further multiplied by ALT_LINE_WEIGHT.
 */
export const PRIMARY_SHARP_BOOKS = [
  { key: "pinnacle",    label: "Pinnacle",    weight: 1.00 },
  { key: "novig",       label: "Novig",       weight: 1.00 },
  { key: "circa_sports",label: "Circa",       weight: 1.00 },
  { key: "draftkings",  label: "DraftKings",  weight: 1.00 },
  { key: "fanduel",     label: "FanDuel",     weight: 1.00 },
  { key: "betmgm",      label: "BetMGM",      weight: 0.85 },
  { key: "caesars",     label: "Caesars",     weight: 0.85 },
  { key: "fanatics",    label: "Fanatics",    weight: 0.85 },
  { key: "hard_rock",   label: "Hard Rock",   weight: 0.70 },
] as const;

export const SECONDARY_SHARP_BOOKS = [
  { key: "bet365",    label: "Bet365",    weight: 0 },
  { key: "unibet",    label: "Unibet",    weight: 0 },
  { key: "betparx",   label: "betPARX",   weight: 0 },
  { key: "lowvig",    label: "LowVig",    weight: 0 },
  { key: "betonline", label: "BetOnline", weight: 0 },
  { key: "bally_bet", label: "Bally",     weight: 0 },
  { key: "betrivers", label: "BetRivers", weight: 0 },
  { key: "fliff",     label: "Fliff",     weight: 0 },
] as const;

export const SHARP_BOOKS = [...PRIMARY_SHARP_BOOKS, ...SECONDARY_SHARP_BOOKS] as const;

export const PRIMARY_BOOK_KEYS = new Set<string>(PRIMARY_SHARP_BOOKS.map((b) => b.key));

/**
 * DFS books shown in the comparison column at reduced weight.
 * These reflect what other DFS platforms are offering for the same prop.
 * Key = OpticOdds sportsbook key for the base/standard slip.
 */
export const DFS_COMPARISON_BOOKS = [
  { key: "prizepicks",               label: "PrizePicks" },
  { key: "underdog_fantasy_2_pick_", label: "Underdog"   },
  { key: "betr_picks",               label: "Betr"       },
  { key: "dabble_3_or_5_pick_",      label: "Dabble"     },
  { key: "draftkings_pick_6_",       label: "DK Pick 6"  },
] as const;

export const DFS_BOOK_KEYS = new Set<string>(DFS_COMPARISON_BOOKS.map((b) => b.key));

/**
 * All OpticOdds API keys to fetch per DFS book to find the best available odds.
 * For each book we check every slip variant and surface the most favorable line.
 */
export const DFS_COMPARISON_SLIP_KEYS: Record<string, string[]> = {
  prizepicks:               ["prizepicks", "prizepicks_5_or_6_pick_flex_"],
  underdog_fantasy_2_pick_: ["underdog_fantasy_2_pick_", "underdog_fantasy_multipliers_"],
  betr_picks:               ["betr_picks"],
  dabble_3_or_5_pick_:      ["dabble_3_or_5_pick_", "dabble_3_or_5_pick_multipliers_"],
  draftkings_pick_6_:       ["draftkings_pick_2_", "draftkings_pick_3_", "draftkings_pick_6_", "draftkings_pick_6_multipliers_"],
};

/** Sharp books hidden from the pills display (still used for consensus). */
export const PILLS_HIDDEN_BOOKS = new Set<string>(["draftkings"]);

export type SharpBookKey = typeof SHARP_BOOKS[number]["key"];

/** Alt-line entries get this additional weight multiplier vs main-line entries. */
export const ALT_LINE_WEIGHT = 0.75;

/** One-way market entries get this additional weight multiplier vs two-way entries. */
export const ONE_WAY_WEIGHT = 0.4;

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
  fixtureId:      string;
  gameTime:       string;
  homeTeam:       string;
  awayTeam:       string;
  player:         string;
  playerId:       string;
  market:         string;
  marketLabel:    string;
  line:           number;
  betrOdds:       number;           // posted odds (e.g. 235, 450)
  effectiveOdds:  number;           // actual obtainable odds (≥400 lines get +500 in the right slip)
  betrImplied:    number;           // implied prob from effectiveOdds (used for edge)
  consensusProb:  number | null;    // weighted sharp consensus for the over
  edge:           number | null;    // consensusProb - betrImplied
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
  twoWayBookCount:    number;          // # books with both sides (higher = more reliable)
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
const OUTLIER_THRESHOLD = 0.15; // probability distance from median to flag as outlier
const OUTLIER_WEIGHT    = 0.10; // weight multiplier applied to outlier books

export function weightedOneSidedConsensus(
  entries: Array<{
    overOdds:   number | null;
    underOdds:  number | null;
    weight:     number;
  }>
): number | null {
  // First pass: compute raw over probability for each entry
  const resolved: Array<{ prob: number; weight: number }> = [];
  for (const { overOdds, underOdds, weight } of entries) {
    let prob: number;
    if (overOdds != null && underOdds != null) {
      prob = noVigProbs(overOdds, underOdds).over;
    } else if (overOdds != null) {
      prob = Math.min(Math.max(americanToImplied(overOdds) / 1.05, 0), 1);
    } else if (underOdds != null) {
      prob = Math.min(Math.max(1 - americanToImplied(underOdds) / 1.05, 0), 1);
    } else {
      continue;
    }
    resolved.push({ prob, weight });
  }

  if (resolved.length === 0) return null;

  // Find median probability to detect outliers
  const sorted = [...resolved].sort((a, b) => a.prob - b.prob);
  const mid    = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 1
    ? sorted[mid].prob
    : (sorted[mid - 1].prob + sorted[mid].prob) / 2;

  // Second pass: weighted average, heavily discounting outliers
  let totalWeight = 0;
  let sumProb     = 0;
  for (const { prob, weight } of resolved) {
    const effectiveWeight = Math.abs(prob - median) > OUTLIER_THRESHOLD
      ? weight * OUTLIER_WEIGHT
      : weight;
    sumProb     += prob * effectiveWeight;
    totalWeight += effectiveWeight;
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

  const res = await fetch(url, { cache: "no-store" });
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
