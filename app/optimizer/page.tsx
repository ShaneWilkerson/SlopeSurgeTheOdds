"use client";

import { useState, useEffect, useCallback } from "react";
import Navbar from "@/components/Navbar";
import { DFS_BOOKS, type DfsBookKey, type OptimizedProp, type SharpBookOdds } from "@/lib/opticodds";

const PAGE_BG  = "#0b0f19";
const CARD_BG  = "#111827";
const ICE      = "#ffffff";
const ICE_50   = "rgba(255,255,255,0.5)";
const ICE_10   = "rgba(255,255,255,0.07)";
const TEAL     = "#00c9a7";
const TEAL_DIM = "rgba(0,201,167,0.15)";
const YELLOW   = "#facc15";
const RED_DIM  = "rgba(239,68,68,0.15)";

function edgeColor(edge: number | null): string {
  if (edge == null) return ICE_50;
  if (edge >= 0.05) return TEAL;
  if (edge >= 0.02) return YELLOW;
  if (edge >= 0)    return ICE_50;
  return "rgba(239,68,68,0.7)";
}

function edgeBg(edge: number | null): string {
  if (edge == null) return "transparent";
  if (edge >= 0.05) return TEAL_DIM;
  if (edge >= 0.02) return "rgba(250,204,21,0.12)";
  if (edge >= 0)    return "transparent";
  return RED_DIM;
}

function fmt(n: number | null, decimals = 1): string {
  if (n == null) return "—";
  return (n * 100).toFixed(decimals) + "%";
}

function fmtOdds(n: number | null): string {
  if (n == null) return "—";
  return n > 0 ? `+${n}` : String(n);
}

function fmtTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("en-US", {
      hour: "numeric", minute: "2-digit", timeZoneName: "short",
    });
  } catch { return iso; }
}

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch { return ""; }
}

function BookOddsPills({ books, side, dfsLine }: { books: SharpBookOdds[]; side: "over" | "under" | null; dfsLine: number }) {
  const relevant = books.filter((b) => {
    const odds = side === "over" ? b.overOdds : b.underOdds;
    return odds != null;
  });
  if (relevant.length === 0) return <span style={{ color: "rgba(255,255,255,0.2)" }}>—</span>;

  return (
    <div className="flex flex-wrap gap-1">
      {relevant.map((b) => {
        const odds = side === "over" ? b.overOdds : b.underOdds;
        const isDifferentLine = !b.exactMatch && b.actualLine != null && b.actualLine !== dfsLine;
        return (
          <span
            key={b.bookKey}
            className="text-xs px-1.5 py-0.5 rounded"
            style={{
              backgroundColor: b.exactMatch ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.03)",
              color:           b.exactMatch ? ICE_50 : "rgba(255,255,255,0.3)",
              border:          `1px solid ${b.exactMatch ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.04)"}`,
              fontVariantNumeric: "tabular-nums",
            }}
            title={isDifferentLine ? `${b.bookLabel} main line is ${b.actualLine} (not ${dfsLine})` : undefined}
          >
            <span style={{ fontSize: "0.65rem", opacity: 0.7 }}>{b.bookLabel.split(" ")[0]}</span>
            {" "}
            <span style={{ fontWeight: 600 }}>{fmtOdds(odds)}</span>
            {isDifferentLine && (
              <span style={{ fontSize: "0.6rem", opacity: 0.55, marginLeft: 2 }}>@{b.actualLine}</span>
            )}
          </span>
        );
      })}
    </div>
  );
}

type SortKey = "edge" | "player" | "market" | "game";

const SPORTS = [
  { key: "baseball", league: "mlb", label: "MLB" },
  { key: "basketball", league: "nba", label: "NBA" },
] as const;
type SportKey = typeof SPORTS[number]["key"];

export default function OptimizerPage() {
  const [activeSport, setActiveSport] = useState<SportKey>("baseball");
  const [activeBook,  setActiveBook]  = useState<DfsBookKey>("prizepicks");
  const [props,       setProps]       = useState<OptimizedProp[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [gameCount,   setGameCount]   = useState(0);
  const [sortKey,     setSortKey]     = useState<SortKey>("edge");
  const [filterMkt,   setFilterMkt]   = useState("all");
  const [lastUpdate,  setLastUpdate]  = useState<Date | null>(null);

  const fetchProps = useCallback(async (book: DfsBookKey, sport: SportKey) => {
    setLoading(true);
    setError(null);
    const sportDef = SPORTS.find((s) => s.key === sport)!;
    try {
      const res  = await fetch(`/api/optimizer?book=${book}&sport=${sportDef.key}&league=${sportDef.league}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load");
      setProps(data.props ?? []);
      setGameCount(data.gameCount ?? 0);
      setLastUpdate(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProps(activeBook, activeSport); }, [activeBook, activeSport, fetchProps]);

  const markets  = ["all", ...Array.from(new Set(props.map((p) => p.market))).sort()];
  const displayed = props
    .filter((p) => filterMkt === "all" || p.market === filterMkt)
    .sort((a, b) => {
      if (sortKey === "edge")   return (b.bestEdge ?? -999) - (a.bestEdge ?? -999);
      if (sortKey === "player") return a.player.localeCompare(b.player);
      if (sortKey === "market") return a.marketLabel.localeCompare(b.marketLabel);
      if (sortKey === "game")   return a.gameTime.localeCompare(b.gameTime);
      return 0;
    });

  return (
    <main style={{ backgroundColor: PAGE_BG, color: ICE, minHeight: "100vh" }}>
      <Navbar />

      <div className="px-4 md:px-8 py-8 max-w-screen-2xl mx-auto">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight mb-1">Main Optimizer</h1>
          <p className="text-sm" style={{ color: ICE_50 }}>
            {SPORTS.find(s=>s.key===activeSport)?.label} · DFS lines vs weighted sharp consensus (FanDuel · DraftKings · Fanatics · Hard Rock · BetMGM · Caesars · BetRivers).
          </p>
        </div>

        {/* Sport toggle */}
        <div className="flex gap-2 mb-4">
          {SPORTS.map((s) => {
            const active = s.key === activeSport;
            return (
              <button
                key={s.key}
                onClick={() => { setActiveSport(s.key); setFilterMkt("all"); }}
                style={{
                  background:   active ? "linear-gradient(to right, #00c9a7, #00b4d8)" : "transparent",
                  color:        active ? PAGE_BG : ICE_50,
                  border:       active ? "none" : `1px solid rgba(255,255,255,0.1)`,
                  borderRadius: "8px",
                }}
                className="px-5 py-2 text-sm font-bold transition-all"
              >
                {s.label}
              </button>
            );
          })}
        </div>

        {/* Book tabs */}
        <div
          className="flex gap-1 mb-5 p-1 rounded-lg overflow-x-auto"
          style={{ backgroundColor: CARD_BG, border: `1px solid ${ICE_10}` }}
        >
          {DFS_BOOKS.map((book) => {
            const active = book.key === activeBook;
            return (
              <button
                key={book.key}
                onClick={() => { setActiveBook(book.key); setFilterMkt("all"); }}
                style={{
                  background:  active ? "linear-gradient(to right, #00c9a7, #00b4d8)" : "transparent",
                  color:       active ? PAGE_BG : ICE_50,
                  borderRadius: "6px",
                  flexShrink: 0,
                }}
                className="px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap"
              >
                {book.label}
              </button>
            );
          })}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <select
            value={filterMkt}
            onChange={(e) => setFilterMkt(e.target.value)}
            style={{ backgroundColor: CARD_BG, border: `1px solid ${ICE_10}`, color: ICE, borderRadius: "8px", outline: "none" }}
            className="px-3 py-2 text-sm"
          >
            {markets.map((m) => (
              <option key={m} value={m} style={{ backgroundColor: CARD_BG }}>
                {m === "all" ? "All Markets" : m.replace(/^player_/,"").replace(/_/g," ").replace(/\b\w/g,(c)=>c.toUpperCase())}
              </option>
            ))}
          </select>

          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            style={{ backgroundColor: CARD_BG, border: `1px solid ${ICE_10}`, color: ICE, borderRadius: "8px", outline: "none" }}
            className="px-3 py-2 text-sm"
          >
            <option value="edge"   style={{ backgroundColor: CARD_BG }}>Sort: Best Edge</option>
            <option value="player" style={{ backgroundColor: CARD_BG }}>Sort: Player</option>
            <option value="market" style={{ backgroundColor: CARD_BG }}>Sort: Market</option>
            <option value="game"   style={{ backgroundColor: CARD_BG }}>Sort: Game Time</option>
          </select>

          <button
            onClick={() => fetchProps(activeBook, activeSport)}
            disabled={loading}
            style={{ border: `1px solid ${ICE_10}`, color: ICE_50, borderRadius: "8px", opacity: loading ? 0.5 : 1 }}
            className="px-3 py-2 text-sm transition-opacity hover:opacity-75"
          >
            {loading ? "Loading…" : "↺ Refresh"}
          </button>

          <span className="text-sm ml-auto" style={{ color: ICE_50 }}>
            {!loading && `${displayed.length} props · ${gameCount} games`}
            {lastUpdate && !loading && (
              <span className="ml-2" style={{ color: "rgba(255,255,255,0.3)" }}>
                · {lastUpdate.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
              </span>
            )}
          </span>
        </div>

        {/* Error */}
        {error && (
          <div style={{ border: `1px solid rgba(239,68,68,0.4)`, borderRadius: "12px", color: "rgb(239,68,68)" }} className="p-4 text-sm mb-4">
            {error}
          </div>
        )}

        {/* Skeleton */}
        {loading && !error && (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} style={{ backgroundColor: CARD_BG, borderRadius: "10px", height: "72px", opacity: 1 - i * 0.1 }} className="animate-pulse" />
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && !error && displayed.length === 0 && (
          <div style={{ backgroundColor: CARD_BG, border: `1px solid ${ICE_10}`, borderRadius: "16px" }} className="p-12 text-center">
            <p className="text-lg font-semibold mb-2" style={{ color: ICE }}>No lines posted yet</p>
            <p className="text-sm" style={{ color: ICE_50 }}>
              {DFS_BOOKS.find((b) => b.key === activeBook)?.label} hasn&apos;t posted lines for upcoming games yet. Check back closer to game time.
            </p>
          </div>
        )}

        {/* Table */}
        {!loading && displayed.length > 0 && (
          <div style={{ backgroundColor: CARD_BG, border: `1px solid ${ICE_10}`, borderRadius: "16px", overflow: "hidden" }}>

            {/* Header */}
            <div
              className="hidden md:grid text-xs font-semibold uppercase tracking-wide px-5 py-3"
              style={{
                color: ICE_50,
                borderBottom: `1px solid ${ICE_10}`,
                gridTemplateColumns: "minmax(140px,1.8fr) 1fr minmax(120px,1fr) 60px 80px 80px minmax(180px,2fr) 80px 70px",
              }}
            >
              <span>Player</span>
              <span>Market</span>
              <span>Game</span>
              <span className="text-center">Line</span>
              <span className="text-center">DFS</span>
              <span className="text-center">Consensus</span>
              <span>Book Odds</span>
              <span className="text-center">Edge</span>
              <span className="text-center">Bet</span>
            </div>

            {/* Rows */}
            {displayed.map((prop, i) => {
              const edge     = prop.bestEdge;
              const rowBg    = i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)";
              const dfsOdds  = prop.bestSide === "over" ? prop.overOdds : prop.underOdds;
              const consPct  = prop.bestSide === "over" ? prop.consensusOverProb : prop.consensusUnderProb;

              return (
                <div key={`${prop.fixtureId}-${prop.player}-${prop.market}-${prop.line}`}>
                  {/* Desktop row */}
                  <div
                    className="hidden md:grid items-center px-5 py-3"
                    style={{
                      gridTemplateColumns: "minmax(140px,1.8fr) 1fr minmax(120px,1fr) 60px 80px 80px minmax(180px,2fr) 80px 70px",
                      background: rowBg,
                      borderBottom: `1px solid ${ICE_10}`,
                    }}
                  >
                    {/* Player */}
                    <div>
                      <span className="text-sm font-semibold">{prop.player}</span>
                    </div>

                    {/* Market */}
                    <div>
                      <span className="text-sm" style={{ color: ICE_50 }}>{prop.marketLabel}</span>
                    </div>

                    {/* Game */}
                    <div>
                      <span className="text-xs" style={{ color: ICE_50 }}>{prop.awayTeam} @ {prop.homeTeam}</span>
                      <br />
                      <span className="text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>
                        {fmtDate(prop.gameTime)} · {fmtTime(prop.gameTime)}
                      </span>
                    </div>

                    {/* Line */}
                    <div className="text-center">
                      <span className="text-sm font-bold">{prop.line}</span>
                      {prop.sharpLine != null && prop.sharpLine !== prop.line && (
                        <div className="text-xs mt-0.5" style={{ color: YELLOW }} title="Sharp market main line">
                          mkt {prop.sharpLine}
                        </div>
                      )}
                    </div>

                    {/* DFS Odds */}
                    <div className="text-center">
                      <span className="text-sm font-mono" style={{ color: ICE_50 }}>{fmtOdds(dfsOdds)}</span>
                    </div>

                    {/* Consensus */}
                    <div className="text-center">
                      {consPct != null ? (
                        <div>
                          <span className="text-sm font-mono font-bold">{fmt(consPct)}</span>
                          {prop.sharpBookCount > 0 && (
                            <div className="text-xs" style={{ color: "rgba(255,255,255,0.25)" }}>
                              {prop.sharpBookCount} book{prop.sharpBookCount > 1 ? "s" : ""}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs" style={{ color: "rgba(255,255,255,0.2)" }}>no sharp</span>
                      )}
                    </div>

                    {/* Book odds */}
                    <div>
                      <BookOddsPills books={prop.sharpBooks} side={prop.bestSide} dfsLine={prop.line} />
                    </div>

                    {/* Edge */}
                    <div className="text-center">
                      <span
                        className="text-sm font-bold px-2 py-0.5 rounded"
                        style={{ color: edgeColor(edge), background: edgeBg(edge) }}
                      >
                        {edge != null ? (edge >= 0 ? "+" : "") + fmt(edge) : "—"}
                      </span>
                    </div>

                    {/* Bet side */}
                    <div className="text-center">
                      {prop.bestSide ? (
                        <span
                          className="text-xs font-bold uppercase px-2 py-1 rounded"
                          style={{
                            background: prop.bestSide === "over" ? TEAL_DIM : "rgba(96,165,250,0.15)",
                            color:      prop.bestSide === "over" ? TEAL     : "#60a5fa",
                          }}
                        >
                          {prop.bestSide}
                        </span>
                      ) : (
                        <span style={{ color: "rgba(255,255,255,0.2)" }}>—</span>
                      )}
                    </div>
                  </div>

                  {/* Mobile card */}
                  <div
                    className="md:hidden px-4 py-4"
                    style={{ borderBottom: `1px solid ${ICE_10}`, background: rowBg }}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <span className="font-semibold text-sm">{prop.player}</span>
                        <span className="text-xs ml-2" style={{ color: ICE_50 }}>{prop.marketLabel}</span>
                      </div>
                      {prop.bestSide && (
                        <span
                          className="text-xs font-bold uppercase px-2 py-1 rounded ml-2"
                          style={{
                            background: prop.bestSide === "over" ? TEAL_DIM : "rgba(96,165,250,0.15)",
                            color:      prop.bestSide === "over" ? TEAL     : "#60a5fa",
                          }}
                        >
                          {prop.bestSide}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 mb-2">
                      <span className="text-xs" style={{ color: ICE_50 }}>{prop.awayTeam} @ {prop.homeTeam}</span>
                      <span className="text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>{fmtDate(prop.gameTime)}</span>
                    </div>

                    <div className="flex items-center gap-6 mb-3">
                      <div>
                        <div className="text-xs mb-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>Line</div>
                        <div className="font-bold text-sm">{prop.line}</div>
                      </div>
                      <div>
                        <div className="text-xs mb-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>DFS</div>
                        <div className="text-sm font-mono" style={{ color: ICE_50 }}>{fmtOdds(dfsOdds)}</div>
                      </div>
                      <div>
                        <div className="text-xs mb-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>Consensus</div>
                        <div className="text-sm font-mono font-bold">{fmt(consPct)}</div>
                      </div>
                      <div>
                        <div className="text-xs mb-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>Edge</div>
                        <span
                          className="text-sm font-bold px-1.5 py-0.5 rounded"
                          style={{ color: edgeColor(edge), background: edgeBg(edge) }}
                        >
                          {edge != null ? (edge >= 0 ? "+" : "") + fmt(edge) : "—"}
                        </span>
                      </div>
                    </div>

                    <BookOddsPills books={prop.sharpBooks} side={prop.bestSide} dfsLine={prop.line} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Legend */}
        {!loading && displayed.length > 0 && (
          <div className="flex flex-wrap gap-4 mt-4 text-xs" style={{ color: ICE_50 }}>
            <span><span style={{ color: TEAL }}>■</span> Edge ≥ 5%</span>
            <span><span style={{ color: YELLOW }}>■</span> Edge 2–5%</span>
            <span style={{ color: "rgba(255,255,255,0.3)" }}>
              Bold book odds = main line · Dimmed = alt line at DFS number
            </span>
          </div>
        )}
      </div>
    </main>
  );
}
