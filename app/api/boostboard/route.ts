import { NextRequest, NextResponse } from "next/server";
import {
  fetchFixturesWithOdds,
  fetchFixtureOdds,
  weightedOneSidedConsensus,
  americanToImplied,
  marketLabel,
  SHARP_BOOKS,
  ALT_LINE_WEIGHT,
  type SharpBookOdds,
  type BoostProp,
} from "@/lib/opticodds";

export const runtime = "nodejs";

/** Minimum American odds to qualify as a Betr boost. */
const MIN_BOOST_ODDS = 175;

function isRelevant(startDate: string, status: string): boolean {
  if (status === "completed") return false;
  const start = new Date(startDate).getTime();
  const now   = Date.now();
  return start >= now - 30 * 60 * 1000 && start <= now + 48 * 60 * 60 * 1000;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sport  = searchParams.get("sport")  ?? "baseball";
  const league = searchParams.get("league") ?? "mlb";

  try {
    // 1. Fixtures that have betr_picks_all_ odds
    const allFixtures = await fetchFixturesWithOdds("betr_picks_all_", sport, league);
    const fixtures    = allFixtures.filter((f) => isRelevant(f.start_date, f.status));

    if (fixtures.length === 0) {
      return NextResponse.json({ props: [], gameCount: 0 });
    }

    // 2. Fetch betr_picks_all_ + all sharp books in parallel per fixture
    const fixtureResults = await Promise.all(
      fixtures.map(async (fixture) => {
        const [betrAllOdds, ...sharpOddsPerBook] = await Promise.all([
          fetchFixtureOdds(fixture.id, "betr_picks_all_"),
          ...SHARP_BOOKS.map((b) => fetchFixtureOdds(fixture.id, b.key)),
        ]);

        const sharpByBook = SHARP_BOOKS.map((b, i) => ({
          bookKey:   b.key,
          bookLabel: b.label,
          weight:    b.weight,
          odds:      sharpOddsPerBook[i].filter((o) => o.market_id?.startsWith("player_")),
        }));

        return { fixture, betrAllOdds, sharpByBook };
      })
    );

    // 3. Build boost props
    const boostProps: BoostProp[] = [];

    for (const { fixture, betrAllOdds, sharpByBook } of fixtureResults) {
      // Filter to boosted picks: player props with price > MIN_BOOST_ODDS (positive American)
      const boosted = betrAllOdds.filter(
        (o) =>
          o.market_id?.startsWith("player_") &&
          o.price > MIN_BOOST_ODDS
      );

      for (const odd of boosted) {
        const playerKey = odd.normalized_selection;
        const marketKey = odd.market_id;
        const line      = odd.points;

        // Per sharp book: find their odds at this exact line
        const sharpBookOdds: SharpBookOdds[] = [];
        const consensusEntries: Array<{
          overOdds:  number;
          underOdds: number | null;
          weight:    number;
        }> = [];

        for (const { bookKey: bk, bookLabel: bl, weight, odds } of sharpByBook) {
          const playerOdds = odds.filter(
            (o) => o.normalized_selection === playerKey && o.market_id === marketKey
          );

          if (playerOdds.length === 0) {
            sharpBookOdds.push({ bookKey: bk, bookLabel: bl, overOdds: null, underOdds: null, isMain: false });
            continue;
          }

          const atLineOver  = playerOdds.find((o) => o.points === line && o.selection_line === "over");
          const atLineUnder = playerOdds.find((o) => o.points === line && o.selection_line === "under");

          // Also try: if the only entry for this line is a one-sided over (common for alt lines)
          const anyAtLine = playerOdds.find((o) => o.points === line);

          if (!anyAtLine) {
            sharpBookOdds.push({ bookKey: bk, bookLabel: bl, overOdds: null, underOdds: null, isMain: false });
            continue;
          }

          const isMain = atLineOver?.is_main ?? atLineUnder?.is_main ?? anyAtLine.is_main;

          sharpBookOdds.push({
            bookKey:   bk,
            bookLabel: bl,
            overOdds:  atLineOver?.price  ?? (anyAtLine.selection_line === "over" ? anyAtLine.price : null),
            underOdds: atLineUnder?.price ?? null,
            isMain,
          });

          const effectiveOverOdds =
            atLineOver?.price ??
            (anyAtLine.selection_line === "over" ? anyAtLine.price : null);

          if (effectiveOverOdds != null) {
            const effectiveWeight = weight * (isMain ? 1.0 : ALT_LINE_WEIGHT);
            consensusEntries.push({
              overOdds:  effectiveOverOdds,
              underOdds: atLineUnder?.price ?? null,
              weight:    effectiveWeight,
            });
          }
        }

        const consensusProb = weightedOneSidedConsensus(consensusEntries);
        const betrImplied   = americanToImplied(odd.price);
        const edge          = consensusProb != null ? consensusProb - betrImplied : null;

        boostProps.push({
          fixtureId:     fixture.id,
          gameTime:      fixture.start_date,
          homeTeam:      fixture.home_team_display,
          awayTeam:      fixture.away_team_display,
          player:        odd.selection,
          playerId:      odd.player_id ?? "",
          market:        marketKey,
          marketLabel:   marketLabel(marketKey),
          line,
          betrOdds:      odd.price,
          betrImplied,
          consensusProb,
          edge,
          sharpBooks:    sharpBookOdds.filter((b) => b.overOdds != null || b.underOdds != null),
          sharpBookCount: consensusEntries.length,
        });
      }
    }

    // Sort by edge descending
    boostProps.sort((a, b) => (b.edge ?? -999) - (a.edge ?? -999));

    return NextResponse.json({ props: boostProps, gameCount: fixtures.length });
  } catch (err) {
    console.error("[boostboard]", err);
    return NextResponse.json({ error: "Failed to fetch BoostBoard data" }, { status: 500 });
  }
}
