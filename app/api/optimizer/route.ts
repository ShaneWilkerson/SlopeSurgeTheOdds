import { NextRequest, NextResponse } from "next/server";
import {
  fetchFixturesWithOdds,
  fetchFixtureOdds,
  weightedOneSidedConsensus,
  americanToImplied,
  marketLabel,
  SHARP_BOOKS,
  DFS_COMPARISON_BOOKS,
  DFS_COMPARISON_SLIP_KEYS,
  DFS_BOOK_KEYS,
  ALT_LINE_WEIGHT,
  ONE_WAY_WEIGHT,
  SLIP_KEY_INFO,
  MARKET_EQUIVALENTS,
  type RawOdd,
  type SharpBookOdds,
  type OptimizedProp,
} from "@/lib/opticodds";

export const runtime = "nodejs";

function isRelevant(startDate: string, status: string): boolean {
  if (status === "completed") return false;
  const start  = new Date(startDate).getTime();
  const now    = Date.now();
  const h48    = 48 * 60 * 60 * 1000;
  return start >= now - 1.5 * 60 * 60 * 1000 && start <= now + h48;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const bookKey = searchParams.get("book") ?? "prizepicks";
  const sport   = searchParams.get("sport") ?? "baseball";
  const league  = searchParams.get("league") ?? "mlb";

  const bookDef = SLIP_KEY_INFO[bookKey];
  if (!bookDef) {
    return NextResponse.json({ error: "Unknown book" }, { status: 400 });
  }

  try {
    // 1. Fixtures that have this DFS book's odds
    const allFixtures = await fetchFixturesWithOdds(bookKey, sport, league);
    const fixtures    = allFixtures.filter((f) => isRelevant(f.start_date, f.status));

    if (fixtures.length === 0) {
      return NextResponse.json({ props: [], gameCount: 0 });
    }

    // 2. For each fixture, fetch DFS odds + sharp books + DFS comparison books in parallel
    const fixtureResults = await Promise.all(
      fixtures.map(async (fixture) => {
        // Collect all unique DFS comparison API keys (excluding active book to avoid dupe)
        const dfsCompApiKeys: string[] = [];
        const dfsCompMeta: Array<{ bookKey: string; bookLabel: string; apiKeys: string[] }> = [];
        for (const book of DFS_COMPARISON_BOOKS) {
          if (book.key === bookKey) continue; // skip active book
          const slipKeys = (DFS_COMPARISON_SLIP_KEYS[book.key] ?? [book.key])
            .filter((k) => k !== bookKey);
          dfsCompMeta.push({ bookKey: book.key, bookLabel: book.label, apiKeys: slipKeys });
          for (const k of slipKeys) {
            if (!dfsCompApiKeys.includes(k)) dfsCompApiKeys.push(k);
          }
        }

        const [dfsOdds, ...allFetched] = await Promise.all([
          fetchFixtureOdds(fixture.id, bookKey),
          ...SHARP_BOOKS.map((b) => fetchFixtureOdds(fixture.id, b.key)),
          ...dfsCompApiKeys.map((k) => fetchFixtureOdds(fixture.id, k)),
        ]);

        const sharpFetched  = allFetched.slice(0, SHARP_BOOKS.length);
        const dfsFetched    = allFetched.slice(SHARP_BOOKS.length);

        // Build sharp books map (used for consensus + display)
        const sharpByBook = SHARP_BOOKS.map((b, i) => ({
          bookKey:   b.key,
          bookLabel: b.label,
          weight:    b.weight,
          isDfs:     false,
          odds:      sharpFetched[i].filter((o) => o.market_id?.startsWith("player_")),
        }));

        // Build DFS comparison books: merge all slip variants, keep best odds per prop
        const dfsApiKeyIndex = new Map(dfsCompApiKeys.map((k, i) => [k, i]));
        const dfsByBook = dfsCompMeta.map(({ bookKey: bk, bookLabel: bl, apiKeys }) => {
          const merged: RawOdd[] = [];
          for (const k of apiKeys) {
            const idx = dfsApiKeyIndex.get(k);
            if (idx != null) merged.push(...dfsFetched[idx].filter((o) => o.market_id?.startsWith("player_")));
          }
          return { bookKey: bk, bookLabel: bl, weight: 0, isDfs: true, odds: merged };
        });

        return { fixture, dfsOdds, sharpByBook: [...sharpByBook, ...dfsByBook] };
      })
    );

    // 3. Build optimized props
    const optimizedProps: OptimizedProp[] = [];

    for (const { fixture, dfsOdds, sharpByBook } of fixtureResults) {
      const dfsPlayer = dfsOdds.filter((o) => o.market_id?.startsWith("player_"));

      // Group DFS props: key = normalizedPlayer::marketId::line
      const dfsGroups = new Map<string, { over: RawOdd | null; under: RawOdd | null }>();
      for (const odd of dfsPlayer) {
        const key = `${odd.normalized_selection}::${odd.market_id}::${odd.points}`;
        if (!dfsGroups.has(key)) dfsGroups.set(key, { over: null, under: null });
        const grp = dfsGroups.get(key)!;
        if (odd.selection_line === "over")  grp.over  = odd;
        if (odd.selection_line === "under") grp.under = odd;
      }

      // For each DFS prop, find sharp odds and build consensus
      for (const [key, { over, under }] of Array.from(dfsGroups)) {
        const ref = over ?? under;
        if (!ref) continue;

        const [playerKey, marketKey, lineStr] = key.split("::");
        const dfsLine = parseFloat(lineStr);

        // Per-book: find odds at exactly the DFS line, prefer main line
        const sharpBookOdds: SharpBookOdds[] = [];
        const consensusEntries: Array<{ overOdds: number | null; underOdds: number | null; weight: number }> = [];
        let twoWayBookCount = 0;
        const fdDkOdds: Record<string, { over: number | null; under: number | null }> = {};

        // Also track the sharp main line for reference
        let sharpMainLine: number | null = null;

        // Equivalent markets to also check if no exact market match
        const equivalents = (MARKET_EQUIVALENTS[marketKey] ?? [])
          .filter((e) => !e.lineCondition || e.lineCondition(dfsLine))
          .map((e) => e.market);

        for (const { bookKey: bk, bookLabel: bl, weight, isDfs, odds } of sharpByBook) {
          // ── DFS comparison books: display only, no consensus contribution ──
          if (isDfs) {
            const propOdds = odds.filter(
              (o) => o.normalized_selection === playerKey && o.market_id === marketKey && o.points === dfsLine
            );
            const overCandidates  = propOdds.filter((o) => o.selection_line === "over").map((o) => o.price);
            const underCandidates = propOdds.filter((o) => o.selection_line === "under").map((o) => o.price);
            const bestOver  = overCandidates.length  > 0 ? Math.max(...overCandidates)  : null;
            const bestUnder = underCandidates.length > 0 ? Math.max(...underCandidates) : null;
            if (bestOver != null || bestUnder != null) {
              sharpBookOdds.push({ bookKey: bk, bookLabel: bl, overOdds: bestOver, underOdds: bestUnder, isMain: true, actualLine: dfsLine, exactMatch: true });
            }
            continue;
          }

          // ── Sharp books: used for consensus + display ──
          const primaryOdds = odds.filter(
            (o) => o.normalized_selection === playerKey && o.market_id === marketKey
          );

          // Check primary market for exact line match first
          const atLineOver  = primaryOdds.find((o) => o.points === dfsLine && o.selection_line === "over");
          const atLineUnder = primaryOdds.find((o) => o.points === dfsLine && o.selection_line === "under");

          // If no exact line match on primary market, try equivalent markets at the same line
          let eqLineOver:  typeof atLineOver  = undefined;
          let eqLineUnder: typeof atLineUnder = undefined;
          let usingEquivalent = false;

          if (!atLineOver && !atLineUnder && equivalents.length > 0) {
            for (const eqMarket of equivalents) {
              const eqOdds = odds.filter(
                (o) => o.normalized_selection === playerKey && o.market_id === eqMarket
              );
              eqLineOver  = eqOdds.find((o) => o.points === dfsLine && o.selection_line === "over");
              eqLineUnder = eqOdds.find((o) => o.points === dfsLine && o.selection_line === "under");
              if (eqLineOver || eqLineUnder) {
                usingEquivalent = true;
                break;
              }
            }
          }

          const useOver  = atLineOver  ?? eqLineOver;
          const useUnder = atLineUnder ?? eqLineUnder;

          // Main line fallback (for reference display when no line match anywhere)
          const allPlayerOdds = primaryOdds.length > 0 ? primaryOdds : [];
          const mainOver  = allPlayerOdds.find((o) => o.is_main && o.selection_line === "over");
          const mainUnder = allPlayerOdds.find((o) => o.is_main && o.selection_line === "under");
          const mainLine  = mainOver?.points ?? mainUnder?.points ?? null;
          if (mainLine != null && sharpMainLine === null) sharpMainLine = mainLine;

          if (bk === "fanduel" || bk === "draftkings") {
            fdDkOdds[bk] = { over: useOver?.price ?? null, under: useUnder?.price ?? null };
          }

          if (useOver || useUnder) {
            const isMain = (useOver?.is_main ?? false) || (useUnder?.is_main ?? false);
            sharpBookOdds.push({
              bookKey: bk, bookLabel: bl,
              overOdds:  useOver?.price  ?? null,
              underOdds: useUnder?.price ?? null,
              isMain, actualLine: dfsLine, exactMatch: !usingEquivalent,
            });
            const isTwoWay = !!(useOver && useUnder);
            if (weight > 0) {
              if (isTwoWay) twoWayBookCount++;
              const effectiveWeight = weight
                * (isMain ? 1.0 : ALT_LINE_WEIGHT)
                * (usingEquivalent ? ALT_LINE_WEIGHT : 1.0)
                * (isTwoWay ? 1.0 : ONE_WAY_WEIGHT);
              consensusEntries.push({
                overOdds:  useOver?.price  ?? null,
                underOdds: useUnder?.price ?? null,
                weight:    effectiveWeight,
              });
            }
          } else if (mainOver || mainUnder) {
            sharpBookOdds.push({
              bookKey: bk, bookLabel: bl,
              overOdds:  mainOver?.price  ?? null,
              underOdds: mainUnder?.price ?? null,
              isMain: true, actualLine: mainLine, exactMatch: false,
            });
          } else {
            sharpBookOdds.push({ bookKey: bk, bookLabel: bl, overOdds: null, underOdds: null, isMain: false, actualLine: null, exactMatch: false });
          }
        }

        // Hard filter: insufficient book coverage
        if (consensusEntries.length < 2 || twoWayBookCount === 0) continue;

        const consensusOver = weightedOneSidedConsensus(consensusEntries);
        const consensus = consensusOver != null
          ? { over: consensusOver, under: 1 - consensusOver }
          : null;

        const dfsOverImplied  = over  ? americanToImplied(over.price)  : 0.5;
        const dfsUnderImplied = under ? americanToImplied(under.price) : 0.5;

        // Only compute edge for sides the DFS book actually offers
        let overEdge  = (consensus && over)  ? consensus.over  - dfsOverImplied  : null;
        let underEdge = (consensus && under) ? consensus.under - dfsUnderImplied : null;

        // Soft penalty: discount edge for props with thin two-way coverage
        if (twoWayBookCount === 1) {
          if (overEdge  != null) overEdge  *= 0.5;
          if (underEdge != null) underEdge *= 0.5;
        } else if (twoWayBookCount === 2) {
          if (overEdge  != null) overEdge  *= 0.75;
          if (underEdge != null) underEdge *= 0.75;
        }

        let bestSide: "over" | "under" | null = null;
        let bestEdge: number | null = null;

        if (overEdge != null && underEdge != null) {
          if (overEdge >= underEdge) { bestSide = "over";  bestEdge = overEdge;  }
          else                       { bestSide = "under"; bestEdge = underEdge; }
        } else if (overEdge  != null) { bestSide = "over";  bestEdge = overEdge;  }
        else if  (underEdge != null)  { bestSide = "under"; bestEdge = underEdge; }

        // Skip if FD or DK are offering >+500 on the side we're taking
        if (bestSide) {
          const fdOdds  = fdDkOdds["fanduel"]?.[bestSide]  ?? null;
          const dkOdds  = fdDkOdds["draftkings"]?.[bestSide] ?? null;
          if ((fdOdds != null && fdOdds > 500) || (dkOdds != null && dkOdds > 500)) continue;
        }

        optimizedProps.push({
          fixtureId:          fixture.id,
          gameTime:           fixture.start_date,
          homeTeam:           fixture.home_team_display,
          awayTeam:           fixture.away_team_display,
          player:             ref.selection,
          playerId:           ref.player_id ?? "",
          market:             ref.market_id,
          marketLabel:        marketLabel(ref.market_id),
          line:               dfsLine,
          overOdds:           over?.price  ?? null,
          underOdds:          under?.price ?? null,
          book:               bookKey,
          bookLabel:          bookDef.label,
          consensusOverProb:  consensus?.over  ?? null,
          consensusUnderProb: consensus?.under ?? null,
          sharpLine:          sharpMainLine,
          overEdge,
          underEdge,
          bestSide,
          bestEdge,
          sharpBooks:         sharpBookOdds.filter((b) => b.overOdds != null || b.underOdds != null),
          sharpBookCount:     consensusEntries.length,
          twoWayBookCount,
        });
      }
    }

    optimizedProps.sort((a, b) => (b.bestEdge ?? -999) - (a.bestEdge ?? -999));

    return NextResponse.json({ props: optimizedProps, gameCount: fixtures.length });
  } catch (err) {
    console.error("[optimizer]", err);
    return NextResponse.json({ error: "Failed to fetch optimizer data" }, { status: 500 });
  }
}
