"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import Navbar from "@/components/Navbar";

const ICE = "#ffffff";
const ICE_50 = "rgba(255, 255, 255, 0.5)";
const ICE_10 = "rgba(255, 255, 255, 0.07)";
const ICE_25 = "rgba(255, 255, 255, 0.15)";
const PAGE_BG = "#0b0f19";
const CARD_BG = "#111827";
const TEAL = "#00c9a7";
const TEAL_10 = "rgba(0, 201, 167, 0.1)";

const features = [
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={TEAL} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
    ),
    title: "Spot the discrepancy instantly",
    description:
      "We compare props across DFS sportsbooks against the wider market in real time. When a line is significantly off from the consensus, you see it the moment it appears.",
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={TEAL} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
    title: "Real-time odds feed",
    description:
      "Lines move fast. Our feed updates continuously so you always see the live gap between the outlier book and the market consensus — never stale data when it counts.",
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={TEAL} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 20V10M12 20V4M6 20v-6" />
      </svg>
    ),
    title: "Edge percentage ranking",
    description:
      "Every discrepancy is ranked by how much edge you're getting. The bigger the gap from consensus, the higher it ranks — we do the math so you don't have to.",
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={TEAL} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>
      </svg>
    ),
    title: "All sports, all props",
    description:
      "NFL, NBA, MLB, NHL and more. Player props, game props, live lines — if any book has a line that beats the market, it surfaces here.",
  },
];

function Logo({ large = false }: { large?: boolean }) {
  return (
    <span
      style={{
        fontWeight: 900,
        letterSpacing: large ? "-0.04em" : "-0.01em",
        lineHeight: 1,
        display: "inline-block",
      }}
    >
      <span style={{
        background: "linear-gradient(to right, #00c9a7, #00b4d8)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        backgroundClip: "text",
      }}>Slope</span>
      <span style={{
        background: "linear-gradient(to right, #00b4d8, #ffffff)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        backgroundClip: "text",
      }}>Surge</span>
    </span>
  );
}

export default function Home() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "duplicate" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setStatus("loading");

    const { error } = await getSupabase().from("waitlist").insert([{ email }]);

    if (!error) {
      setStatus("success");
      setEmail("");
    } else if (error.code === "23505") {
      setStatus("duplicate");
    } else {
      setStatus("error");
    }
  }

  return (
    <main style={{ backgroundColor: PAGE_BG, color: ICE, minHeight: "100vh" }}>
      <Navbar />

      {/* HERO */}
      <section className="px-6 py-24 md:py-36 text-center max-w-4xl mx-auto">
        <div
          className="inline-block text-xs font-semibold tracking-widest uppercase mb-6 px-3 py-1 rounded-full"
          style={{
            border: `1px solid ${ICE_25}`,
            color: ICE_50,
          }}
        >
          Now in Beta · Join the Waitlist
        </div>

        <h1 className="text-6xl md:text-8xl font-black tracking-tight mb-6 leading-none">
          <Logo large />
        </h1>

        <p
          className="text-xl md:text-2xl font-semibold mb-4 tracking-wide"
          style={{ color: ICE }}
        >
          Find value in the market using math.
        </p>

        <p
          className="text-base md:text-lg max-w-2xl mx-auto mb-10 leading-relaxed"
          style={{ color: ICE_50 }}
        >
          SlopeSurge scans DFS sportsbooks against the wider market in real
          time — surfacing props where one book has meaningfully better odds
          than the consensus. Spot the gap, bet it before it closes.
        </p>

        <a
          href="#waitlist"
          style={{
            background: "linear-gradient(to right, #00c9a7, #00b4d8)",
            color: PAGE_BG,
            borderRadius: "8px",
          }}
          className="inline-block px-8 py-4 font-bold text-base transition-opacity hover:opacity-85"
        >
          Get Early Access
        </a>
      </section>

      {/* FEATURES */}
      <section className="px-6 py-20 max-w-6xl mx-auto">
        <h2
          className="text-center text-2xl md:text-3xl font-bold mb-14 tracking-tight"
          style={{ color: ICE }}
        >
          Better odds exist. We find them for you.
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              style={{
                backgroundColor: CARD_BG,
                border: `1px solid ${ICE_10}`,
                borderRadius: "12px",
              }}
              className="p-8"
            >
              <div className="mb-4 inline-flex p-2 rounded-lg" style={{ backgroundColor: TEAL_10 }}>{f.icon}</div>
              <h3 className="text-lg font-bold mb-2" style={{ color: ICE }}>
                {f.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: ICE_50 }}>
                {f.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* WAITLIST */}
      <section
        id="waitlist"
        className="px-6 py-24 max-w-2xl mx-auto text-center"
      >
        <div
          style={{
            backgroundColor: CARD_BG,
            border: `1px solid ${ICE_10}`,
            borderRadius: "16px",
          }}
          className="p-10 md:p-14"
        >
          <h2
            className="text-3xl md:text-4xl font-black mb-3 tracking-tight"
            style={{ color: ICE }}
          >
            Get early access
          </h2>
          <p className="text-sm mb-8" style={{ color: ICE_50 }}>
            We&apos;re onboarding a limited number of bettors. Drop your email
            and we&apos;ll reach out when your spot is ready.
          </p>

          {status === "success" ? (
            <div
              style={{
                border: `1px solid ${ICE_25}`,
                borderRadius: "10px",
                color: ICE,
              }}
              className="px-6 py-4 text-sm font-semibold"
            >
              You&apos;re on the list. We&apos;ll be in touch.
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="email"
                required
                placeholder="your@email.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status !== "idle") setStatus("idle");
                }}
                style={{
                  backgroundColor: PAGE_BG,
                  border: `1px solid ${ICE_10}`,
                  color: ICE,
                  borderRadius: "8px",
                  outline: "none",
                }}
                className="flex-1 px-4 py-3 text-sm"
              />
              <button
                type="submit"
                disabled={status === "loading"}
                style={{
                  background: "linear-gradient(to right, #00c9a7, #00b4d8)",
                  color: PAGE_BG,
                  borderRadius: "8px",
                  opacity: status === "loading" ? 0.7 : 1,
                  cursor: status === "loading" ? "not-allowed" : "pointer",
                }}
                className="px-6 py-3 font-bold text-sm whitespace-nowrap transition-opacity hover:opacity-85"
              >
                {status === "loading" ? "Joining..." : "Join Waitlist"}
              </button>
            </form>
          )}

          {status === "duplicate" && (
            <p className="mt-3 text-sm" style={{ color: ICE_50 }}>
              That email is already on the list — you&apos;re good.
            </p>
          )}
          {status === "error" && (
            <p className="mt-3 text-sm" style={{ color: ICE_50 }}>
              Something went wrong. Please try again.
            </p>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer
        style={{ borderTop: `1px solid ${ICE_10}`, color: ICE_50 }}
        className="px-6 py-8 text-center text-xs"
      >
        <Logo /> · © {new Date().getFullYear()} SlopeSurge. All rights reserved.
      </footer>
    </main>
  );
}
