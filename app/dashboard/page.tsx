"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

const ICE = "#BAE6FD";
const ICE_50 = "rgba(186, 230, 253, 0.5)";
const ICE_10 = "rgba(186, 230, 253, 0.1)";
const ICE_25 = "rgba(186, 230, 253, 0.25)";
const PAGE_BG = "#0f2a35";
const CARD_BG = "#0a1a22";

function Logo() {
  return (
    <span style={{ fontWeight: 900, letterSpacing: "-0.01em", lineHeight: 1 }}>
      <span style={{ color: ICE }}>Slope</span>
      <span style={{ color: ICE, opacity: 0.45 }}>Surge</span>
    </span>
  );
}

function SkeletonCard() {
  return (
    <div
      style={{
        backgroundColor: CARD_BG,
        border: `1px solid ${ICE_10}`,
        borderRadius: "12px",
      }}
      className="p-6 w-full max-w-xl mx-auto"
    >
      {/* shimmer rows */}
      <div className="flex items-center gap-3 mb-4">
        <div
          className="rounded-full animate-pulse"
          style={{ width: 10, height: 10, backgroundColor: ICE_25, flexShrink: 0 }}
        />
        <div
          className="rounded animate-pulse"
          style={{ height: 10, width: "40%", backgroundColor: ICE_25 }}
        />
        <div
          className="rounded animate-pulse ml-auto"
          style={{ height: 10, width: "20%", backgroundColor: ICE_25 }}
        />
      </div>
      <div className="flex flex-col gap-2 mb-5">
        <div className="rounded animate-pulse" style={{ height: 10, width: "80%", backgroundColor: ICE_25 }} />
        <div className="rounded animate-pulse" style={{ height: 10, width: "60%", backgroundColor: ICE_25 }} />
      </div>
      <div className="flex gap-3">
        <div className="rounded animate-pulse" style={{ height: 32, width: 100, backgroundColor: ICE_25 }} />
        <div className="rounded animate-pulse" style={{ height: 32, width: 80, backgroundColor: ICE_25 }} />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getSupabase().auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.push("/login");
      } else {
        setUserEmail(data.user.email ?? null);
      }
    });
  }, [router]);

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

  const avatarLetter = userEmail ? userEmail[0].toUpperCase() : "?";
  const truncatedEmail = userEmail
    ? userEmail.length > 22 ? userEmail.slice(0, 22) + "…" : userEmail
    : "";

  return (
    <main style={{ backgroundColor: PAGE_BG, minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* FIXED NAVBAR */}
      <nav
        style={{
          backgroundColor: CARD_BG,
          borderBottom: `1px solid ${ICE_10}`,
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
        }}
        className="px-6 py-3"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-6">
          {/* LEFT — Logo */}
          <Link href="/dashboard">
            <Logo />
          </Link>

          {/* CENTER — Nav links */}
          <div className="hidden md:flex items-center gap-6">
            {["Feed", "Leaderboard", "Settings"].map(label => (
              <span
                key={label}
                className="text-sm font-semibold cursor-pointer transition-opacity hover:opacity-75"
                style={{ color: label === "Feed" ? ICE : ICE_50 }}
              >
                {label}
              </span>
            ))}
          </div>

          {/* RIGHT — User + dropdown */}
          <div className="flex items-center gap-3 relative" ref={dropdownRef}>
            <span className="text-sm hidden sm:block" style={{ color: ICE_50 }}>
              {truncatedEmail}
            </span>

            {/* Avatar */}
            <button
              onClick={() => setDropdownOpen(prev => !prev)}
              style={{
                backgroundColor: ICE_25,
                border: `1px solid ${ICE_25}`,
                borderRadius: "50%",
                width: 34,
                height: 34,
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

            {/* Dropdown */}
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

      {/* MAIN CONTENT */}
      <div className="flex-1 px-6 pt-28 pb-16 max-w-7xl mx-auto w-full">
        <div className="mb-10">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight mb-1" style={{ color: ICE }}>
            Signal Feed
          </h1>
          <p className="text-sm" style={{ color: ICE_50 }}>
            Live signals from profitable Polymarket wallets
          </p>
        </div>

        {/* EMPTY STATE */}
        <div className="flex flex-col items-center justify-center py-16 gap-8">
          {/* Pulsing dot + scanning text */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative flex items-center justify-center">
              <div
                className="animate-ping absolute"
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  backgroundColor: ICE,
                  opacity: 0.3,
                }}
              />
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  backgroundColor: ICE,
                }}
              />
            </div>
            <p className="text-sm font-semibold" style={{ color: ICE_50 }}>
              Scanning Polymarket for sharp activity...
            </p>
          </div>

          {/* Skeleton signal cards */}
          <div className="w-full flex flex-col gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </div>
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
