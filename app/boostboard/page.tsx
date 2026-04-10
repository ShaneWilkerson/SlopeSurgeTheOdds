"use client";

import { useState, useEffect, useCallback } from "react";
import Navbar from "@/components/Navbar";
import { PRIMARY_BOOK_KEYS, type BoostProp, type SharpBookOdds } from "@/lib/opticodds";

const PAGE_BG  = "#0b0f19";
const CARD_BG  = "#111827";
const ICE      = "#ffffff";
const ICE_50   = "rgba(255,255,255,0.5)";
const ICE_10   = "rgba(255,255,255,0.07)";
const TEAL     = "#00c9a7";
const TEAL_DIM = "rgba(0,201,167,0.15)";
const YELLOW   = "#facc15";

function edgeColor(edge: number | null): string {
  if (edge == null) return ICE_50;
  if (edge >= 0.08) return TEAL;
  if (edge >= 0.04) return YELLOW;
  if (edge >= 0)    return ICE_50;
  return "rgba(239,68,68,0.7)";
}

function edgeBg(edge: number | null): string {
  if (edge == null) return "transparent";
  if (edge >= 0.08) return TEAL_DIM;
  if (edge >= 0.04) return "rgba(250,204,21,0.12)";
  return "transparent";
}

function fmt(n: number | null, decimals = 1): string {
  if (n == null) return "—";
  return (n * 100).toFixed(decimals) + "%";
}

function fmtOdds(n: number | null): string {
  if (n == null) return "—";
  return n > 0 ? `+${n}` : String(n);
}

function probToAmerican(prob: number | null): string {
  if (prob == null || prob <= 0 || prob >= 1) return "—";
  const odds = prob >= 0.5
    ? Math.round(-(prob / (1 - prob)) * 100)
    : Math.round(((1 - prob) / prob) * 100);
  return odds > 0 ? `+${odds}` : String(odds);
}

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch { return ""; }
}

function fmtTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZoneName: "short" });
  } catch { return iso; }
}

function isLiveGame(gameTime: string): boolean {
  return Date.now() >= new Date(gameTime).getTime();
}

function LiveBadge() {
  return (
    <span
      className="inline-flex items-center gap-1"
      style={{ color: "#f87171", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.05em" }}
    >
      <span
        style={{
          display: "inline-block",
          width: 7,
          height: 7,
          borderRadius: "50%",
          backgroundColor: "#ef4444",
          boxShadow: "0 0 6px 2px rgba(239,68,68,0.7)",
          animation: "livePulse 1.2s ease-in-out infinite",
          flexShrink: 0,
        }}
      />
      LIVE
      <style>{`
        @keyframes livePulse {
          0%, 100% { opacity: 1; box-shadow: 0 0 6px 2px rgba(239,68,68,0.7); }
          50% { opacity: 0.4; box-shadow: 0 0 2px 1px rgba(239,68,68,0.3); }
        }
      `}</style>
    </span>
  );
}

/** Color-coded Betr odds badge — brighter green for high boosts, yellow for standard */
function BetrOddsBadge({ betrOdds, effectiveOdds }: { betrOdds: number; effectiveOdds: number }) {
  const isHigh = betrOdds >= 400;
  return (
    <span
      className="text-sm font-black px-2 py-0.5 rounded"
      style={{
        background: isHigh ? "rgba(0,201,167,0.2)" : "rgba(250,204,21,0.15)",
        color:      isHigh ? TEAL                  : YELLOW,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      +{effectiveOdds}
    </span>
  );
}

function BoostBookPill({ b }: { b: SharpBookOdds }) {
  if (b.overOdds == null) return null;
  return (
    <span
      className="text-xs px-1.5 py-0.5 rounded"
      style={{
        backgroundColor: b.isMain ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.04)",
        color:           b.isMain ? ICE_50 : "rgba(255,255,255,0.35)",
        border:          `1px solid ${b.isMain ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.05)"}`,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <span style={{ fontSize: "0.65rem", opacity: 0.7 }}>{b.bookLabel.split(" ")[0]}</span>
      {" "}
      <span style={{ fontWeight: 600 }}>{fmtOdds(b.overOdds)}</span>
      {b.underOdds != null && (
        <span style={{ opacity: 0.5 }}> / {fmtOdds(b.underOdds)}</span>
      )}
    </span>
  );
}

function BookOddsPills({ books }: { books: SharpBookOdds[] }) {
  const [expanded, setExpanded] = useState(false);

  const relevant  = books.filter((b) => b.overOdds != null);
  const primary   = relevant.filter((b) => PRIMARY_BOOK_KEYS.has(b.bookKey));
  const secondary = relevant.filter((b) => !PRIMARY_BOOK_KEYS.has(b.bookKey));

  if (relevant.length === 0) return <span style={{ color: "rgba(255,255,255,0.2)" }}>no sharp line</span>;

  return (
    <div className="flex flex-wrap gap-1 items-center">
      {primary.map((b) => <BoostBookPill key={b.bookKey} b={b} />)}
      {expanded && secondary.map((b) => <BoostBookPill key={b.bookKey} b={b} />)}
      {secondary.length > 0 && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="text-xs px-1.5 py-0.5 rounded"
          style={{
            backgroundColor: "rgba(255,255,255,0.04)",
            color: "rgba(255,255,255,0.35)",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {expanded ? "less ▴" : `+${secondary.length} more ▾`}
        </button>
      )}
    </div>
  );
}

const SPORTS = [
  { key: "baseball",   league: "mlb", label: "MLB" },
  { key: "basketball", league: "nba", label: "NBA" },
] as const;
type SportKey = typeof SPORTS[number]["key"];
type SortKey = "edge" | "player" | "market" | "odds";

export default function BoostBoardPage() {
  const [activeSport, setActiveSport] = useState<SportKey>("baseball");
  const [props,       setProps]       = useState<BoostProp[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [gameCount,   setGameCount]   = useState(0);
  const [sortKey,     setSortKey]     = useState<SortKey>("edge");
  const [filterMkt,   setFilterMkt]   = useState("all");
  const [lastUpdate,  setLastUpdate]  = useState<Date | null>(null);

  const fetchProps = useCallback(async (sport: SportKey) => {
    setLoading(true);
    setError(null);
    const sportDef = SPORTS.find((s) => s.key === sport)!;
    try {
      const res  = await fetch(`/api/boostboard?sport=${sportDef.key}&league=${sportDef.league}`);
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

  useEffect(() => { fetchProps(activeSport); }, [activeSport, fetchProps]);

  const markets  = ["all", ...Array.from(new Set(props.map((p) => p.market))).sort()];

  const displayed = props
    .filter((p) => filterMkt === "all" || p.market === filterMkt)
    .sort((a, b) => {
      if (sortKey === "edge")   return (b.edge ?? -999) - (a.edge ?? -999);
      if (sortKey === "player") return a.player.localeCompare(b.player);
      if (sortKey === "market") return a.marketLabel.localeCompare(b.marketLabel);
      if (sortKey === "odds")   return b.betrOdds - a.betrOdds;
      return 0;
    });

  return (
    <main style={{ backgroundColor: PAGE_BG, color: ICE, minHeight: "100vh" }}>
      <Navbar />

      <div className="px-4 md:px-8 py-8 max-w-screen-2xl mx-auto">

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/boostboard-rocket.png" alt="BoostBoard" style={{ width: 28, height: 28, objectFit: "contain" }} />
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">BoostBoard</h1>
          </div>
          <p className="text-sm" style={{ color: ICE_50 }}>
            Betr boosted alt lines (+175 or better) vs weighted sharp consensus. Only lines where sharp books agree are shown.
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
                {m === "all" ? "All Markets" : m.replace(/^player_/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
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
            <option value="odds"   style={{ backgroundColor: CARD_BG }}>Sort: Highest Odds</option>
            <option value="player" style={{ backgroundColor: CARD_BG }}>Sort: Player</option>
            <option value="market" style={{ backgroundColor: CARD_BG }}>Sort: Market</option>
          </select>

          <button
            onClick={() => fetchProps(activeSport)}
            disabled={loading}
            style={{ border: `1px solid ${ICE_10}`, color: ICE_50, borderRadius: "8px", opacity: loading ? 0.5 : 1 }}
            className="px-3 py-2 text-sm transition-opacity hover:opacity-75"
          >
            {loading ? "Loading…" : "↺ Refresh"}
          </button>

          <span className="text-sm ml-auto" style={{ color: ICE_50 }}>
            {!loading && `${displayed.length} boosts · ${gameCount} games`}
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
            <p className="text-lg font-semibold mb-2" style={{ color: ICE }}>No boosts available</p>
            <p className="text-sm" style={{ color: ICE_50 }}>
              Betr hasn&apos;t posted boosted lines yet for upcoming games. Check back same-day — boosts usually appear a few hours before tip.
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
                gridTemplateColumns: "minmax(140px,1.8fr) 1fr minmax(120px,1fr) 60px 90px 80px minmax(180px,2fr) 80px",
              }}
            >
              <span>Player</span>
              <span>Market</span>
              <span>Game</span>
              <span className="text-center">Line</span>
              <span className="text-center">Betr Boost</span>
              <span className="text-center">Consensus</span>
              <span className="text-center">Sharp Odds</span>
              <span className="text-center">Edge</span>
            </div>

            {/* Rows */}
            {displayed.map((prop, i) => {
              const rowBg = i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)";

              return (
                <div key={`${prop.fixtureId}-${prop.player}-${prop.market}-${prop.line}-${prop.betrOdds}`}>
                  {/* Desktop */}
                  <div
                    className="hidden md:grid items-center px-5 py-3"
                    style={{
                      gridTemplateColumns: "minmax(140px,1.8fr) 1fr minmax(120px,1fr) 60px 90px 80px minmax(180px,2fr) 80px",
                      background: rowBg,
                      borderBottom: `1px solid ${ICE_10}`,
                    }}
                  >
                    <div>
                      <span className="text-sm font-semibold">{prop.player}</span>
                    </div>

                    <div>
                      <span className="text-sm" style={{ color: ICE_50 }}>{prop.marketLabel}</span>
                    </div>

                    <div>
                      <span className="text-xs" style={{ color: ICE_50 }}>{prop.awayTeam} @ {prop.homeTeam}</span>
                      <br />
                      {isLiveGame(prop.gameTime) ? (
                        <LiveBadge />
                      ) : (
                        <span className="text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>
                          {fmtDate(prop.gameTime)} · {fmtTime(prop.gameTime)}
                        </span>
                      )}
                    </div>

                    <div className="text-center">
                      <span className="text-sm font-bold">{prop.line}</span>
                    </div>

                    <div className="text-center">
                      <BetrOddsBadge betrOdds={prop.betrOdds} effectiveOdds={prop.effectiveOdds} />
                    </div>

                    {/* Sharp consensus */}
                    <div className="text-center">
                      {prop.consensusProb != null ? (
                        <div>
                          <span className="text-sm font-mono font-bold">{probToAmerican(prop.consensusProb)}</span>
                          <div className="text-xs" style={{ color: "rgba(255,255,255,0.25)" }}>
                            {prop.sharpBookCount} book{prop.sharpBookCount !== 1 ? "s" : ""}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs" style={{ color: "rgba(255,255,255,0.2)" }}>no sharp</span>
                      )}
                    </div>

                    {/* Sharp book odds */}
                    <div>
                      <BookOddsPills books={prop.sharpBooks} />
                    </div>

                    {/* Edge */}
                    <div className="text-center">
                      <span
                        className="text-sm font-bold px-2 py-0.5 rounded"
                        style={{ color: edgeColor(prop.edge), background: edgeBg(prop.edge) }}
                      >
                        {prop.edge != null ? (prop.edge >= 0 ? "+" : "") + fmt(prop.edge) : "—"}
                      </span>
                    </div>
                  </div>

                  {/* Mobile */}
                  <div
                    className="md:hidden px-4 py-4"
                    style={{ borderBottom: `1px solid ${ICE_10}`, background: rowBg }}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <span className="font-semibold text-sm">{prop.player}</span>
                        <span className="text-xs ml-2" style={{ color: ICE_50 }}>{prop.marketLabel}</span>
                      </div>
                      <BetrOddsBadge betrOdds={prop.betrOdds} effectiveOdds={prop.effectiveOdds} />
                    </div>

                    <div className="flex items-center gap-4 mb-3">
                      <span className="text-xs" style={{ color: ICE_50 }}>{prop.awayTeam} @ {prop.homeTeam}</span>
                      {isLiveGame(prop.gameTime) ? (
                        <LiveBadge />
                      ) : (
                        <span className="text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>{fmtDate(prop.gameTime)}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-5 mb-3">
                      <div>
                        <div className="text-xs mb-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>Line</div>
                        <div className="font-bold text-sm">{prop.line}</div>
                      </div>
                      <div>
                        <div className="text-xs mb-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>Consensus</div>
                        <div className="text-sm font-mono font-bold">{probToAmerican(prop.consensusProb)}</div>
                      </div>
                      <div>
                        <div className="text-xs mb-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>Edge</div>
                        <span
                          className="text-sm font-bold px-1.5 py-0.5 rounded"
                          style={{ color: edgeColor(prop.edge), background: edgeBg(prop.edge) }}
                        >
                          {prop.edge != null ? (prop.edge >= 0 ? "+" : "") + fmt(prop.edge) : "—"}
                        </span>
                      </div>
                    </div>

                    <BookOddsPills books={prop.sharpBooks} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Legend */}
        {!loading && displayed.length > 0 && (
          <div className="flex flex-wrap gap-4 mt-4 text-xs" style={{ color: ICE_50 }}>
            <span><span style={{ color: TEAL }}>■</span> Edge ≥ 8% — Strong boost</span>
            <span><span style={{ color: YELLOW }}>■</span> Edge 4–8% — Moderate boost</span>
            <span style={{ color: "rgba(255,255,255,0.3)" }}>
              Break-even = probability Betr needs to hit for +EV · Consensus = sharp no-vig estimate
            </span>
          </div>
        )}
      </div>
    </main>
  );
}
