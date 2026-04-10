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
  return start >= now - 1.5 * 60 * 60 * 1000 && start <= now + 48 * 60 * 60 * 1000;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sport  = searchParams.get("sport")  ?? "baseball";
  const league = searchParams.get("league") ?? "mlb";

  try {
    const allFixtures = await fetchFixturesWithOdds("betr_picks_all_", sport, league);
    const fixtures    = allFixtures.filter((f) => isRelevant(f.start_date, f.status));

    if (fixtures.length === 0) {
      return NextResponse.json({ props: [], gameCount: 0 });
    }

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

    const boostProps: BoostProp[] = [];

    for (const { fixture, betrAllOdds, sharpByBook } of fixtureResults) {
      const boosted = betrAllOdds.filter(
        (o) => o.market_id?.startsWith("player_") && o.price > MIN_BOOST_ODDS
      );

      for (const odd of boosted) {
        const playerKey = odd.normalized_selection;
        const marketKey = odd.market_id;
        const line      = odd.points;

        const sharpBookOdds: SharpBookOdds[] = [];
        const consensusEntries: Array<{
          overOdds:  number;
          underOdds: number | null;
          weight:    number;
        }> = [];
        const fdDkOverOdds: Record<string, number | null> = {};

        for (const { bookKey: bk, bookLabel: bl, weight, odds } of sharpByBook) {
          const playerOdds = odds.filter(
            (o) => o.normalized_selection === playerKey && o.market_id === marketKey
          );

          if (playerOdds.length === 0) {
            sharpBookOdds.push({ bookKey: bk, bookLabel: bl, overOdds: null, underOdds: null, isMain: false, actualLine: null, exactMatch: false });
            continue;
          }

          const atLineOver  = playerOdds.find((o) => o.points === line && o.selection_line === "over");
          const atLineUnder = playerOdds.find((o) => o.points === line && o.selection_line === "under");
          const anyAtLine   = playerOdds.find((o) => o.points === line);

          if (!anyAtLine) {
            sharpBookOdds.push({ bookKey: bk, bookLabel: bl, overOdds: null, underOdds: null, isMain: false, actualLine: null, exactMatch: false });
            continue;
          }

          const isMain   = atLineOver?.is_main ?? atLineUnder?.is_main ?? anyAtLine.is_main;
          const overOdds = atLineOver?.price ?? (anyAtLine.selection_line === "over" ? anyAtLine.price : null);
          const underOdds = atLineUnder?.price ?? null;

          sharpBookOdds.push({ bookKey: bk, bookLabel: bl, overOdds, underOdds, isMain, actualLine: line, exactMatch: true });

          if (bk === "fanduel" || bk === "draftkings") {
            fdDkOverOdds[bk] = overOdds;
          }

          if (overOdds != null) {
            const effectiveWeight = weight * (isMain ? 1.0 : ALT_LINE_WEIGHT);
            consensusEntries.push({ overOdds, underOdds, weight: effectiveWeight });
          }
        }

        // Skip if FD or DK are offering >+500 on the over (side we're taking)
        const fdOver = fdDkOverOdds["fanduel"]  ?? null;
        const dkOver = fdDkOverOdds["draftkings"] ?? null;
        if ((fdOver != null && fdOver > 500) || (dkOver != null && dkOver > 500)) continue;

        const consensusProb  = weightedOneSidedConsensus(consensusEntries);
        // +450 lines are obtainable at +500 in the right slip type
        const effectiveOdds  = odd.price >= 400 ? 500 : odd.price;
        const betrImplied    = americanToImplied(effectiveOdds);
        const edge           = consensusProb != null ? consensusProb - betrImplied : null;

        boostProps.push({
          fixtureId:      fixture.id,
          gameTime:       fixture.start_date,
          homeTeam:       fixture.home_team_display,
          awayTeam:       fixture.away_team_display,
          player:         odd.selection,
          playerId:       odd.player_id ?? "",
          market:         marketKey,
          marketLabel:    marketLabel(marketKey),
          line,
          betrOdds:       odd.price,
          effectiveOdds,
          betrImplied,
          consensusProb,
          edge,
          sharpBooks:     sharpBookOdds.filter((b) => b.overOdds != null || b.underOdds != null),
          sharpBookCount: consensusEntries.length,
          sharpMainLine:  null,
        });
      }
    }

    boostProps.sort((a, b) => (b.edge ?? -999) - (a.edge ?? -999));

    return NextResponse.json({ props: boostProps, gameCount: fixtures.length });
  } catch (err) {
    console.error("[boostboard]", err);
    return NextResponse.json({ error: "Failed to fetch BoostBoard data" }, { status: 500 });
  }
}
