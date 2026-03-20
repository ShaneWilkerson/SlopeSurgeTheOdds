"use client";

import Link from "next/link";
import Navbar from "@/components/Navbar";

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

const steps = [
  {
    num: "01",
    title: "We scan Polymarket 24/7",
    description:
      "Our engine monitors every trade placed by historically profitable wallets in real time — no delays, no gaps.",
  },
  {
    num: "02",
    title: "You get the signal instantly",
    description:
      "The moment a sharp wallet makes a move, it appears on your feed in seconds with a confidence score.",
  },
  {
    num: "03",
    title: "One click to copy the bet",
    description:
      "Click the signal, get taken directly to Polymarket with your bet amount pre-filled. No fumbling, no delay.",
  },
];

const faqs = [
  {
    q: "Is this legal?",
    a: "Yes. SlopeSurge is a market intelligence tool. We surface publicly available on-chain data. You make your own trading decisions.",
  },
  {
    q: "What is Polymarket?",
    a: "Polymarket is the world's largest prediction market. Users bet on real world outcomes using crypto. All trades are public on the blockchain.",
  },
  {
    q: "How accurate are the signals?",
    a: "Signals come from wallets with verified long-term profit records. We show you their full track record so you can decide.",
  },
  {
    q: "Do I need a Polymarket account?",
    a: "Yes. SlopeSurge shows you the signals — Polymarket is where you place the bets. Signing up on Polymarket is free.",
  },
];

export default function WelcomePage() {
  return (
    <main style={{ backgroundColor: PAGE_BG, color: ICE, minHeight: "100vh" }}>
      <Navbar />

      {/* HERO */}
      <section className="px-6 py-20 text-center max-w-3xl mx-auto">
        <div
          className="inline-block text-xs font-semibold tracking-widest uppercase mb-6 px-3 py-1 rounded-full"
          style={{ border: `1px solid ${ICE_25}`, color: ICE_50 }}
        >
          Account created
        </div>
        <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4" style={{ color: ICE }}>
          You&apos;re in. Here&apos;s how it works.
        </h1>
        <p className="text-base md:text-lg" style={{ color: ICE_50 }}>
          Before you dive in, here&apos;s everything you need to know to get the most out of SlopeSurge.
        </p>
      </section>

      {/* SECTION A — HOW IT WORKS */}
      <section className="px-6 pb-24 max-w-5xl mx-auto">
        <h2 className="text-xl font-bold mb-10 tracking-tight text-center" style={{ color: ICE }}>
          How it works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step, i) => (
            <div
              key={step.num}
              style={{
                backgroundColor: CARD_BG,
                border: `1px solid ${ICE_10}`,
                borderRadius: "12px",
                position: "relative",
              }}
              className="p-8"
            >
              {/* connector line between cards on desktop */}
              {i < steps.length - 1 && (
                <div
                  className="hidden md:block absolute top-10 -right-3 w-6 h-px"
                  style={{ backgroundColor: ICE_25 }}
                />
              )}
              <div
                className="text-xs font-black tracking-widest mb-4 inline-block px-2 py-0.5 rounded"
                style={{ color: ICE, border: `1px solid ${ICE_25}` }}
              >
                {step.num}
              </div>
              <h3 className="text-base font-bold mb-2" style={{ color: ICE }}>
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: ICE_50 }}>
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION B — PRICING */}
      <section className="px-6 pb-24 max-w-lg mx-auto text-center">
        <h2 className="text-xl font-bold mb-2 tracking-tight" style={{ color: ICE }}>
          Simple pricing
        </h2>
        <p className="text-sm mb-10" style={{ color: ICE_50 }}>
          One plan. No hidden fees. Cancel any time.
        </p>

        <div
          style={{
            backgroundColor: CARD_BG,
            border: `1px solid ${ICE_25}`,
            borderRadius: "16px",
          }}
          className="p-10"
        >
          <div
            className="inline-block text-xs font-semibold tracking-widest uppercase mb-6 px-3 py-1 rounded-full"
            style={{ border: `1px solid ${ICE_25}`, color: ICE_50 }}
          >
            7-day free trial
          </div>

          <div className="mb-1">
            <span className="text-5xl font-black" style={{ color: ICE }}>$29</span>
            <span className="text-base font-medium ml-1" style={{ color: ICE_50 }}>/month</span>
          </div>
          <p className="text-sm mb-8" style={{ color: ICE_50 }}>
            after your free trial ends
          </p>

          <ul className="text-sm text-left flex flex-col gap-3 mb-8">
            {[
              "Real-time signal feed",
              "One-click copy trading",
              "Smart bankroll sizing",
              "Full wallet leaderboard",
              "Unlimited signals",
            ].map(feature => (
              <li key={feature} className="flex items-center gap-3">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="7" stroke={ICE} strokeOpacity="0.25" strokeWidth="1" />
                  <path d="M5 8l2 2 4-4" stroke={ICE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span style={{ color: ICE_50 }}>{feature}</span>
              </li>
            ))}
          </ul>

          <button
            style={{
              backgroundColor: ICE,
              color: CARD_BG,
              borderRadius: "8px",
              width: "100%",
              cursor: "pointer",
            }}
            className="py-3 font-bold text-sm transition-opacity hover:opacity-85"
          >
            Start Free Trial
          </button>
          <p className="text-xs mt-3" style={{ color: ICE_50 }}>
            No credit card required to start.
          </p>
        </div>
      </section>

      {/* SECTION C — FAQ */}
      <section className="px-6 pb-24 max-w-2xl mx-auto">
        <h2 className="text-xl font-bold mb-10 tracking-tight text-center" style={{ color: ICE }}>
          Common questions
        </h2>
        <div className="flex flex-col gap-4">
          {faqs.map(faq => (
            <div
              key={faq.q}
              style={{
                backgroundColor: CARD_BG,
                border: `1px solid ${ICE_10}`,
                borderRadius: "10px",
              }}
              className="p-6"
            >
              <p className="font-bold text-sm mb-2" style={{ color: ICE }}>
                {faq.q}
              </p>
              <p className="text-sm leading-relaxed" style={{ color: ICE_50 }}>
                {faq.a}
              </p>
            </div>
          ))}
        </div>

        <div className="text-center mt-14">
          <Link
            href="/dashboard"
            style={{ backgroundColor: ICE, color: CARD_BG, borderRadius: "8px" }}
            className="inline-block px-10 py-4 font-bold text-sm transition-opacity hover:opacity-85"
          >
            Go to my Dashboard
          </Link>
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
