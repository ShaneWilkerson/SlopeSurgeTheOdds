"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

const ICE        = "#BAE6FD";
const ICE_50     = "rgba(186, 230, 253, 0.5)";
const ICE_10     = "rgba(186, 230, 253, 0.1)";
const ICE_25     = "rgba(186, 230, 253, 0.25)";
const PAGE_BG    = "#0f2a35";
const CARD_BG    = "#0a1a22";
const GREEN      = "#4ade80";
const GREEN_10   = "rgba(74, 222, 128, 0.1)";
const GREEN_25   = "rgba(74, 222, 128, 0.25)";

interface Signal {
  id:               number
  created_at:       string
  wallet_address:   string
  market_title:     string
  market_url:       string
  market_liquidity: number
  trade_size:       number
  trade_price:      number
  trade_side:       string
  wallet_roi:       number | null
  wallet_trades:    number | null
}

function timeAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60)   return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

function fmt(n: number, decimals = 0): string {
  return n.toLocaleString(undefined, { maximumFractionDigits: decimals })
}

function Logo() {
  return (
    <span style={{ fontWeight: 900, letterSpacing: "-0.01em", lineHeight: 1 }}>
      <span style={{ color: ICE }}>Slope</span>
      <span style={{ color: ICE, opacity: 0.45 }}>Surge</span>
    </span>
  );
}

function SignalCard({ signal, isNew }: { signal: Signal; isNew: boolean }) {
  const short = `${signal.wallet_address.slice(0, 6)}...${signal.wallet_address.slice(-4)}`;
  const pricePct = Math.round(signal.trade_price * 100);

  return (
    <div
      style={{
        backgroundColor: CARD_BG,
        border: `1px solid ${isNew ? GREEN_25 : ICE_10}`,
        borderRadius: "12px",
        transition: "border-color 2s ease",
      }}
      className="p-5 w-full"
    >
      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Live dot */}
          <div className="relative flex items-center justify-center flex-shrink-0" style={{ width: 10, height: 10 }}>
            {isNew && (
              <div
                className="animate-ping absolute"
                style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: GREEN, opacity: 0.4 }}
              />
            )}
            <div style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: isNew ? GREEN : ICE_25, flexShrink: 0 }} />
          </div>

          {/* Side badge */}
          <span
            style={{
              backgroundColor: GREEN_10,
              color: GREEN,
              borderRadius: "6px",
              fontSize: 11,
              fontWeight: 700,
              padding: "2px 8px",
              letterSpacing: "0.04em",
            }}
          >
            {signal.trade_side}
          </span>

          {/* Price */}
          <span style={{ color: ICE_50, fontSize: 12, fontWeight: 600 }}>
            {pricePct}¢
          </span>
        </div>

        <span style={{ color: ICE_50, fontSize: 12, flexShrink: 0 }}>
          {timeAgo(signal.created_at)}
        </span>
      </div>

      {/* MARKET TITLE */}
      <p className="font-bold mb-3 leading-snug" style={{ color: ICE, fontSize: 15 }}>
        {signal.market_title}
      </p>

      {/* STATS ROW */}
      <div className="flex flex-wrap gap-4 mb-4">
        <div>
          <p style={{ color: ICE_50, fontSize: 11, fontWeight: 600, marginBottom: 2 }}>BET SIZE</p>
          <p style={{ color: ICE, fontSize: 15, fontWeight: 800 }}>${fmt(signal.trade_size)}</p>
        </div>
        <div>
          <p style={{ color: ICE_50, fontSize: 11, fontWeight: 600, marginBottom: 2 }}>LIQUIDITY</p>
          <p style={{ color: ICE, fontSize: 15, fontWeight: 800 }}>${fmt(signal.market_liquidity)}</p>
        </div>
        {signal.wallet_roi !== null && (
          <div>
            <p style={{ color: ICE_50, fontSize: 11, fontWeight: 600, marginBottom: 2 }}>WALLET ROI</p>
            <p style={{ color: GREEN, fontSize: 15, fontWeight: 800 }}>+{signal.wallet_roi.toFixed(1)}%</p>
          </div>
        )}
        {signal.wallet_trades !== null && (
          <div>
            <p style={{ color: ICE_50, fontSize: 11, fontWeight: 600, marginBottom: 2 }}>TRADES</p>
            <p style={{ color: ICE, fontSize: 15, fontWeight: 800 }}>{fmt(signal.wallet_trades)}</p>
          </div>
        )}
      </div>

      {/* BOTTOM ROW */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <span
          style={{
            color: ICE_50,
            fontSize: 12,
            fontFamily: "monospace",
            backgroundColor: ICE_10,
            borderRadius: "6px",
            padding: "3px 8px",
          }}
        >
          {short}
        </span>

        <a
          href={`https://polymarket.com/${signal.market_url}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: ICE,
            fontSize: 12,
            fontWeight: 700,
            textDecoration: "none",
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}
          className="hover:opacity-70 transition-opacity"
        >
          View on Polymarket →
        </a>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative flex items-center justify-center">
        <div
          className="animate-ping absolute"
          style={{ width: 16, height: 16, borderRadius: "50%", backgroundColor: ICE, opacity: 0.3 }}
        />
        <div style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: ICE }} />
      </div>
      <p className="text-sm font-semibold" style={{ color: ICE_50 }}>
        Scanning Polymarket for sharp activity...
      </p>
      <p className="text-xs text-center max-w-xs" style={{ color: ICE_25 }}>
        Signals appear here when an approved wallet places a qualifying bet.
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [signals, setSignals]         = useState<Signal[]>([]);
  const [newIds, setNewIds]           = useState<Set<number>>(new Set());
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  // Auth check (disabled — open access for now)
  useEffect(() => {
    getSupabase().auth.getUser().then(({ data }) => {
      if (data.user) setUserEmail(data.user.email ?? null);
    });
  }, []);

  // Load existing signals + subscribe to new ones via Realtime
  useEffect(() => {
    // Initial load
    fetch("/api/signals")
      .then(r => r.ok ? r.json() : [])
      .then((data: Signal[]) => setSignals(data));

    // Realtime subscription — fires instantly on INSERT
    const channel = getSupabase()
      .channel("signals-feed")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "signals" },
        (payload) => {
          const incoming = payload.new as Signal;
          setSignals(prev => [incoming, ...prev].slice(0, 50));
          setNewIds(new Set([incoming.id]));
          setTimeout(() => setNewIds(new Set()), 5000);
        }
      )
      .subscribe();

    return () => { getSupabase().removeChannel(channel); };
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleSignOut() {
    await getSupabase().auth.signOut();
    router.push("/login");
  }

  const avatarLetter  = userEmail ? userEmail[0].toUpperCase() : "?";
  const truncatedEmail = userEmail
    ? userEmail.length > 22 ? userEmail.slice(0, 22) + "…" : userEmail
    : "";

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
          <Link href="/dashboard"><Logo /></Link>

          <div className="hidden md:flex items-center gap-6">
            {[
              { label: "Feed",        href: "/dashboard" },
              { label: "Leaderboard", href: "/leaderboard" },
            ].map(({ label, href }) => (
              <Link
                key={label}
                href={href}
                className="text-sm font-semibold transition-opacity hover:opacity-75"
                style={{ color: label === "Feed" ? ICE : ICE_50, textDecoration: "none" }}
              >
                {label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3 relative" ref={dropdownRef}>
            <span className="text-sm hidden sm:block" style={{ color: ICE_50 }}>{truncatedEmail}</span>
            <button
              onClick={() => setDropdownOpen(prev => !prev)}
              style={{
                backgroundColor: ICE_25,
                border: `1px solid ${ICE_25}`,
                borderRadius: "50%",
                width: 34, height: 34,
                color: ICE,
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {avatarLetter}
            </button>

            {dropdownOpen && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 10px)",
                  right: 0,
                  backgroundColor: CARD_BG,
                  border: `1px solid ${ICE_10}`,
                  borderRadius: "10px",
                  minWidth: 160,
                  zIndex: 100,
                  overflow: "hidden",
                }}
              >
                {[
                  { label: "Settings", action: () => setDropdownOpen(false) },
                  { label: "Sign Out", action: handleSignOut },
                ].map(item => (
                  <button
                    key={item.label}
                    onClick={item.action}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      background: "none",
                      border: "none",
                      color: item.label === "Sign Out" ? "#E24B4A" : ICE,
                      cursor: "pointer",
                      padding: "10px 16px",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                    className="hover:opacity-75 transition-opacity"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* CONTENT */}
      <div className="flex-1 px-4 md:px-6 pt-28 pb-16 max-w-3xl mx-auto w-full">

        {/* HEADER */}
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight mb-1" style={{ color: ICE }}>
              Signal Feed
            </h1>
            <p className="text-sm" style={{ color: ICE_50 }}>
              Live bets from verified profitable wallets
            </p>
          </div>

          {/* Live indicator */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="relative flex items-center justify-center" style={{ width: 8, height: 8 }}>
              <div
                className="animate-ping absolute"
                style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: GREEN, opacity: 0.5 }}
              />
              <div style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: GREEN }} />
            </div>
            <span style={{ color: GREEN, fontSize: 12, fontWeight: 700 }}>LIVE</span>
          </div>
        </div>

        {/* SIGNAL LIST */}
        {signals.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="flex flex-col gap-4">
            {signals.map(signal => (
              <SignalCard
                key={signal.id}
                signal={signal}
                isNew={newIds.has(signal.id)}
              />
            ))}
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
