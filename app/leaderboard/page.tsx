"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const ICE        = "#BAE6FD";
const ICE_50     = "rgba(186, 230, 253, 0.5)";
const ICE_10     = "rgba(186, 230, 253, 0.1)";
const ICE_25     = "rgba(186, 230, 253, 0.25)";
const PAGE_BG    = "#0f2a35";
const CARD_BG    = "#0a1a22";
const GREEN      = "#4ade80";
const GREEN_10   = "rgba(74, 222, 128, 0.1)";
const GOLD       = "#facc15";
const SILVER     = "#94a3b8";
const BRONZE     = "#c47c3e";

interface Wallet {
  address:        string
  trade_count:    number
  total_roi:      number
  last_scored_at: string
}

function Logo() {
  return (
    <span style={{ fontWeight: 900, letterSpacing: "-0.01em", lineHeight: 1 }}>
      <span style={{ color: ICE }}>Slope</span>
      <span style={{ color: ICE, opacity: 0.45 }}>Surge</span>
    </span>
  );
}

function RankBadge({ rank }: { rank: number }) {
  const color = rank === 1 ? GOLD : rank === 2 ? SILVER : rank === 3 ? BRONZE : ICE_50;
  const label = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`;
  return (
    <span style={{ color, fontSize: rank <= 3 ? 18 : 13, fontWeight: 700, minWidth: 32, display: "inline-block", textAlign: "center" }}>
      {label}
    </span>
  );
}

export default function LeaderboardPage() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then(r => r.ok ? r.json() : [])
      .then((data: Wallet[]) => { setWallets(data); setLoading(false); });
  }, []);

  return (
    <main style={{ backgroundColor: PAGE_BG, minHeight: "100vh", display: "flex", flexDirection: "column" }}>

      {/* NAVBAR */}
      <nav
        style={{
          backgroundColor: CARD_BG,
          borderBottom: `1px solid ${ICE_10}`,
          position: "fixed",
          top: 0, left: 0, right: 0,
          zIndex: 50,
        }}
        className="px-6 py-3"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-6">
          <Link href="/"><Logo /></Link>

          <div className="hidden md:flex items-center gap-6">
            {[
              { label: "Feed", href: "/dashboard" },
              { label: "Leaderboard", href: "/leaderboard" },
            ].map(({ label, href }) => (
              <Link
                key={label}
                href={href}
                className="text-sm font-semibold transition-opacity hover:opacity-75"
                style={{ color: label === "Leaderboard" ? ICE : ICE_50, textDecoration: "none" }}
              >
                {label}
              </Link>
            ))}
          </div>

          <Link
            href="/login"
            className="text-sm font-semibold transition-opacity hover:opacity-75"
            style={{ color: ICE_50, textDecoration: "none" }}
          >
            Log in
          </Link>
        </div>
      </nav>

      {/* CONTENT */}
      <div className="flex-1 px-4 md:px-6 pt-28 pb-16 max-w-3xl mx-auto w-full">

        {/* HEADER */}
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight mb-1" style={{ color: ICE }}>
            Smart Money Leaderboard
          </h1>
          <p className="text-sm" style={{ color: ICE_50 }}>
            Verified profitable wallets ranked by ROI
          </p>
        </div>

        {/* TABLE */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <p className="text-sm font-semibold" style={{ color: ICE_50 }}>Loading...</p>
          </div>
        ) : wallets.length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <p className="text-sm font-semibold" style={{ color: ICE_50 }}>No approved wallets yet.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {wallets.map((wallet, i) => {
              const rank   = i + 1;
              const short  = `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`;
              return (
                <div
                  key={wallet.address}
                  style={{
                    backgroundColor: CARD_BG,
                    border: `1px solid ${rank <= 3 ? ICE_25 : ICE_10}`,
                    borderRadius: "12px",
                  }}
                  className="p-4 flex items-center gap-4"
                >
                  {/* Rank */}
                  <RankBadge rank={rank} />

                  {/* Wallet */}
                  <div className="flex-1 min-w-0">
                    <p
                      style={{
                        color: ICE,
                        fontSize: 13,
                        fontFamily: "monospace",
                        fontWeight: 600,
                      }}
                    >
                      {short}
                    </p>
                    <p style={{ color: ICE_50, fontSize: 11, marginTop: 2 }}>
                      {wallet.trade_count.toLocaleString()} trades
                    </p>
                  </div>

                  {/* ROI */}
                  <div
                    style={{
                      backgroundColor: GREEN_10,
                      borderRadius: "8px",
                      padding: "4px 12px",
                      textAlign: "center",
                      flexShrink: 0,
                    }}
                  >
                    <p style={{ color: GREEN, fontSize: 15, fontWeight: 800 }}>
                      +{wallet.total_roi.toFixed(1)}%
                    </p>
                    <p style={{ color: GREEN, fontSize: 10, opacity: 0.7, fontWeight: 600 }}>ROI</p>
                  </div>

                  {/* Polymarket link */}
                  <a
                    href={`https://polymarket.com/profile/${wallet.address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: ICE_50,
                      fontSize: 11,
                      fontWeight: 700,
                      textDecoration: "none",
                      flexShrink: 0,
                    }}
                    className="hidden sm:block hover:opacity-70 transition-opacity"
                  >
                    View →
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* FOOTER */}
      <footer
        style={{ borderTop: `1px solid ${ICE_10}`, color: ICE_50 }}
        className="px-6 py-6 text-center text-xs"
      >
        SlopeSurge © {new Date().getFullYear()}
      </footer>
    </main>
  );
}
