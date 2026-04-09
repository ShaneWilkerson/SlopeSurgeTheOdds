import { NextRequest, NextResponse } from "next/server";
import {
  fetchFixturesWithOdds,
  fetchFixtureOdds,
  weightedConsensus,
  americanToImplied,
  marketLabel,
  SHARP_BOOKS,
  ALT_LINE_WEIGHT,
  DFS_BOOKS,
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
  return start >= now - 30 * 60 * 1000 && start <= now + h48;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const bookKey = searchParams.get("book") ?? "prizepicks";
  const sport   = searchParams.get("sport") ?? "baseball";
  const league  = searchParams.get("league") ?? "mlb";

  const bookDef = DFS_BOOKS.find((b) => b.key === bookKey);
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

    // 2. For each fixture, fetch DFS odds + all sharp books in parallel
    const fixtureResults = await Promise.all(
      fixtures.map(async (fixture) => {
        const [dfsOdds, ...sharpOddsPerBook] = await Promise.all([
          fetchFixtureOdds(fixture.id, bookKey),
          ...SHARP_BOOKS.map((b) => fetchFixtureOdds(fixture.id, b.key)),
        ]);

        // Map each book's results alongside its metadata
        const sharpByBook = SHARP_BOOKS.map((b, i) => ({
          bookKey:   b.key,
          bookLabel: b.label,
          weight:    b.weight,
          odds:      sharpOddsPerBook[i].filter((o) => o.market_id?.startsWith("player_")),
        }));

        return { fixture, dfsOdds, sharpByBook };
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
        const consensusEntries: Array<{ overOdds: number; underOdds: number; weight: number }> = [];

        // Also track the sharp main line for reference
        let sharpMainLine: number | null = null;

        for (const { bookKey: bk, bookLabel: bl, weight, odds } of sharpByBook) {
          // Find any entry for this player + market
          const playerOdds = odds.filter(
            (o) =>
              o.normalized_selection === playerKey &&
              o.market_id === marketKey
          );

          if (playerOdds.length === 0) {
            sharpBookOdds.push({ bookKey: bk, bookLabel: bl, overOdds: null, underOdds: null, isMain: false });
            continue;
          }

          // Record the main sharp line for reference
          const mainEntry = playerOdds.find((o) => o.is_main);
          if (mainEntry && sharpMainLine === null) {
            sharpMainLine = mainEntry.points;
          }

          // Find over and under at the DFS line specifically
          const atLineOver  = playerOdds.find((o) => o.points === dfsLine && o.selection_line === "over");
          const atLineUnder = playerOdds.find((o) => o.points === dfsLine && o.selection_line === "under");

          // If neither side at this exact line, this book has no usable odds for display
          if (!atLineOver && !atLineUnder) {
            sharpBookOdds.push({ bookKey: bk, bookLabel: bl, overOdds: null, underOdds: null, isMain: false });
            continue;
          }

          const isMain = (atLineOver?.is_main ?? false) || (atLineUnder?.is_main ?? false);

          sharpBookOdds.push({
            bookKey:   bk,
            bookLabel: bl,
            overOdds:  atLineOver?.price  ?? null,
            underOdds: atLineUnder?.price ?? null,
            isMain,
          });

          // Contribute to consensus only if we have BOTH sides
          if (atLineOver && atLineUnder) {
            const effectiveWeight = weight * (isMain ? 1.0 : ALT_LINE_WEIGHT);
            consensusEntries.push({
              overOdds:  atLineOver.price,
              underOdds: atLineUnder.price,
              weight:    effectiveWeight,
            });
          }
        }

        const consensus = weightedConsensus(consensusEntries);

        const dfsOverImplied  = over  ? americanToImplied(over.price)  : 0.5;
        const dfsUnderImplied = under ? americanToImplied(under.price) : 0.5;

        const overEdge  = consensus ? consensus.over  - dfsOverImplied  : null;
        const underEdge = consensus ? consensus.under - dfsUnderImplied : null;

        let bestSide: "over" | "under" | null = null;
        let bestEdge: number | null = null;

        if (overEdge != null && underEdge != null) {
          if (overEdge >= underEdge) { bestSide = "over";  bestEdge = overEdge;  }
          else                       { bestSide = "under"; bestEdge = underEdge; }
        } else if (overEdge  != null) { bestSide = "over";  bestEdge = overEdge;  }
        else if  (underEdge != null)  { bestSide = "under"; bestEdge = underEdge; }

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
