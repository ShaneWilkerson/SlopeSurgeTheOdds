"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";

const ICE = "#BAE6FD";
const ICE_50 = "rgba(186, 230, 253, 0.5)";
const ICE_10 = "rgba(186, 230, 253, 0.1)";
const ICE_25 = "rgba(186, 230, 253, 0.25)";
const PAGE_BG = "#0f2a35";
const CARD_BG = "#0a1a22";

const features = [
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={ICE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
    title: "Real-time signal detection",
    description:
      "We track the wallets of long-term profitable Polymarket accounts and alert you the moment they make a move — in seconds.",
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={ICE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    ),
    title: "One-click copy trading",
    description:
      "See a signal, click once. SlopeSurge takes you directly to the market on Polymarket with your bet amount pre-filled. No fumbling, no delay.",
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={ICE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
    title: "Smart bankroll sizing",
    description:
      "Enter your bankroll once. We calculate the suggested bet size for every signal automatically so you never have to do the math.",
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={ICE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
    title: "Follow the sharp money",
    description:
      "Stop guessing. Start following the accounts that have a proven track record of being right.",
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
      <span style={{ color: ICE }}>Slope</span>
      <span style={{ color: ICE, opacity: 0.45 }}>Surge</span>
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
      {/* NAV */}
      <nav
        style={{
          borderBottom: `1px solid ${ICE_10}`,
          backgroundColor: CARD_BG,
        }}
        className="px-6 py-4"
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Logo />
          <a
            href="#waitlist"
            style={{
              border: `1px solid ${ICE_25}`,
              color: ICE,
              borderRadius: "6px",
            }}
            className="px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-75"
          >
            Join Waitlist
          </a>
        </div>
      </nav>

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
          Ride the slope. Own the surge.
        </p>

        <p
          className="text-base md:text-lg max-w-2xl mx-auto mb-10 leading-relaxed"
          style={{ color: ICE_50 }}
        >
          SlopeSurge monitors Polymarket in real time and surfaces bets being
          placed by historically profitable accounts. When a sharp wallet moves,
          you see it in seconds — and copy it in one click.
        </p>

        <a
          href="#waitlist"
          style={{
            backgroundColor: ICE,
            color: CARD_BG,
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
          Built for speed. Designed for the edge.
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
              <div className="mb-4">{f.icon}</div>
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
            We&apos;re onboarding a limited number of users. Drop your email and
            we&apos;ll reach out when your spot is ready.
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
                  backgroundColor: ICE,
                  color: CARD_BG,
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
