import { NextRequest, NextResponse } from "next/server";
import {
  fetchFixturesWithOdds,
  fetchFixtureOdds,
  marketLabel,
  SECONDARY_SHARP_BOOKS,
  DFS_COMPARISON_BOOKS,
  DFS_COMPARISON_SLIP_KEYS,
  MARKET_EQUIVALENTS,
  SLIP_KEY_INFO,
  type SharpBookOdds,
} from "@/lib/opticodds";

export const runtime = "nodejs";

function isRelevant(startDate: string, status: string): boolean {
  if (status === "completed") return false;
  const start = new Date(startDate).getTime();
  const now   = Date.now();
  return start >= now - 1.5 * 60 * 60 * 1000 && start <= now + 48 * 60 * 60 * 1000;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const bookKey = searchParams.get("book") ?? "prizepicks";
  const sport   = searchParams.get("sport") ?? "baseball";
  const league  = searchParams.get("league") ?? "mlb";

  if (!SLIP_KEY_INFO[bookKey]) {
    return NextResponse.json({ error: "Unknown book" }, { status: 400 });
  }

  try {
    const allFixtures = await fetchFixturesWithOdds(bookKey, sport, league);
    const fixtures    = allFixtures.filter((f) => isRelevant(f.start_date, f.status));

    if (fixtures.length === 0) {
      return NextResponse.json({ books: {} });
    }

    // DFS comparison: one API key per book, skip active book
    const dfsCompBooks = DFS_COMPARISON_BOOKS
      .filter((b) => b.key !== bookKey)
      .map((b) => ({
        bookKey:   b.key,
        bookLabel: b.label,
        apiKey:    DFS_COMPARISON_SLIP_KEYS[b.key]?.[0] ?? b.key,
      }))
      .filter((b) => b.apiKey !== bookKey);

    // Result map: propKey -> SharpBookOdds[]
    const result: Record<string, SharpBookOdds[]> = {};

    await Promise.all(
      fixtures.map(async (fixture) => {
        const [dfsOdds, ...allFetched] = await Promise.all([
          fetchFixtureOdds(fixture.id, bookKey),
          ...SECONDARY_SHARP_BOOKS.map((b) => fetchFixtureOdds(fixture.id, b.key)),
          ...dfsCompBooks.map((b) => fetchFixtureOdds(fixture.id, b.apiKey)),
        ]);

        const secFetched = allFetched.slice(0, SECONDARY_SHARP_BOOKS.length);
        const dfsFetched = allFetched.slice(SECONDARY_SHARP_BOOKS.length);

        const booksByBook = [
          ...SECONDARY_SHARP_BOOKS.map((b, i) => ({
            bookKey:   b.key,
            bookLabel: b.label,
            isDfs:     false,
            odds:      secFetched[i].filter((o) => o.market_id?.startsWith("player_")),
          })),
          ...dfsCompBooks.map((b, i) => ({
            bookKey:   b.bookKey,
            bookLabel: b.bookLabel,
            isDfs:     true,
            odds:      dfsFetched[i].filter((o) => o.market_id?.startsWith("player_")),
          })),
        ];

        // Get DFS prop list from the active book
        const dfsPlayer = dfsOdds.filter((o) => o.market_id?.startsWith("player_"));
        const seen = new Set<string>();

        for (const odd of dfsPlayer) {
          const playerKey = odd.normalized_selection;
          const marketKey = odd.market_id;
          const dfsLine   = odd.points;
          const propKey   = `${fixture.id}::${odd.selection}::${marketLabel(marketKey)}::${dfsLine}`;

          if (seen.has(propKey)) continue;
          seen.add(propKey);

          const equivalents = (MARKET_EQUIVALENTS[marketKey] ?? [])
            .filter((e) => !e.lineCondition || e.lineCondition(dfsLine))
            .map((e) => e.market);

          const propBooks: SharpBookOdds[] = [];

          for (const { bookKey: bk, bookLabel: bl, isDfs, odds } of booksByBook) {
            if (isDfs) {
              // DFS: show best odds at exact line
              const propOdds = odds.filter(
                (o) => o.normalized_selection === playerKey && o.market_id === marketKey && o.points === dfsLine
              );
              const bestOver  = propOdds.filter((o) => o.selection_line === "over").map((o) => o.price);
              const bestUnder = propOdds.filter((o) => o.selection_line === "under").map((o) => o.price);
              const overOdds  = bestOver.length  > 0 ? Math.max(...bestOver)  : null;
              const underOdds = bestUnder.length > 0 ? Math.max(...bestUnder) : null;
              if (overOdds != null || underOdds != null) {
                propBooks.push({ bookKey: bk, bookLabel: bl, overOdds, underOdds, isMain: true, actualLine: dfsLine, exactMatch: true });
              }
              continue;
            }

            // Sharp: exact line match, then equivalent market
            const primaryOdds = odds.filter(
              (o) => o.normalized_selection === playerKey && o.market_id === marketKey
            );
            let atLineOver  = primaryOdds.find((o) => o.points === dfsLine && o.selection_line === "over");
            let atLineUnder = primaryOdds.find((o) => o.points === dfsLine && o.selection_line === "under");
            let usingEquivalent = false;

            if (!atLineOver && !atLineUnder && equivalents.length > 0) {
              for (const eqMarket of equivalents) {
                const eqOdds  = odds.filter((o) => o.normalized_selection === playerKey && o.market_id === eqMarket);
                atLineOver  = eqOdds.find((o) => o.points === dfsLine && o.selection_line === "over");
                atLineUnder = eqOdds.find((o) => o.points === dfsLine && o.selection_line === "under");
                if (atLineOver || atLineUnder) { usingEquivalent = true; break; }
              }
            }

            if (atLineOver || atLineUnder) {
              const isMain = (atLineOver?.is_main ?? false) || (atLineUnder?.is_main ?? false);
              propBooks.push({
                bookKey: bk, bookLabel: bl,
                overOdds:  atLineOver?.price  ?? null,
                underOdds: atLineUnder?.price ?? null,
                isMain, actualLine: dfsLine, exactMatch: !usingEquivalent,
              });
            }
          }

          if (propBooks.length > 0) {
            if (!result[propKey]) result[propKey] = [];
            result[propKey].push(...propBooks);
          }
        }
      })
    );

    return NextResponse.json({ books: result });
  } catch (err) {
    console.error("[optimizer/secondary]", err);
    return NextResponse.json({ error: "Failed to fetch secondary data" }, { status: 500 });
  }
}
