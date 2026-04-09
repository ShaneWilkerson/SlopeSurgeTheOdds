"use client";

import { useState, useEffect, useRef } from "react";
import { getSupabase } from "@/lib/supabase";
import Navbar from "@/components/Navbar";

function useFadeIn() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { el.classList.add("is-visible"); observer.disconnect(); } },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return ref;
}

const ICE = "#ffffff";
const ICE_50 = "rgba(255, 255, 255, 0.5)";
const ICE_10 = "rgba(255, 255, 255, 0.07)";
const ICE_25 = "rgba(255, 255, 255, 0.15)";
const PAGE_BG = "#0b0f19";
const CARD_BG = "#111827";
const TEAL = "#00c9a7";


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
  const fadeH2   = useFadeIn();
  const fadeRow1 = useFadeIn();
  const fadeRow2 = useFadeIn();
  const fadeRow3 = useFadeIn();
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
      <section className="px-6 py-32 md:py-48 text-center max-w-5xl mx-auto">
        <div
          className="inline-block text-xs font-semibold tracking-widest uppercase mb-8 px-4 py-1.5 rounded-full"
          style={{
            border: `1px solid ${ICE_25}`,
            color: ICE_50,
          }}
        >
          Now in Beta · Join the Waitlist
        </div>

        <h1 className="text-5xl sm:text-7xl md:text-9xl font-black tracking-tight mb-8 leading-none">
          <Logo large />
        </h1>

        <p
          className="text-xl sm:text-2xl md:text-4xl font-semibold mb-6 tracking-wide"
          style={{ color: ICE }}
        >
          Find value in the market using math.
        </p>

        <p
          className="text-base md:text-xl max-w-2xl mx-auto mb-12 leading-relaxed"
          style={{ color: ICE_50 }}
        >
          SlopeSurge scans DFS sportsbooks for value in real time, surfacing props where one book has better odds than the rest. Spot the gap, bet it before it closes.
        </p>

        <a
          href="#waitlist"
          style={{
            background: "linear-gradient(to right, #00c9a7, #00b4d8)",
            color: PAGE_BG,
            borderRadius: "8px",
          }}
          className="inline-block px-10 py-5 font-bold text-lg transition-opacity hover:opacity-85"
        >
          Get Early Access
        </a>
      </section>

      {/* FEATURES */}
      <section className="px-6 pt-24 pb-8 md:py-24 max-w-5xl mx-auto">
        <h2
          ref={fadeH2}
          className="fade-in-section text-center text-3xl md:text-4xl font-black mb-20 tracking-tight"
          style={{ color: ICE }}
        >
          Better odds exist. We find them for you.
        </h2>

        <div className="flex flex-col gap-12 md:gap-28">

          {/* Row 1 — BoostBoard — text left, icon right */}
          <div ref={fadeRow1} className="fade-in-section flex flex-col md:flex-row items-start gap-8 md:gap-36">
            <div className="flex-1">
              <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: TEAL }}>Alt Optimizer</p>
              <h3 className="text-2xl md:text-3xl font-black mb-4 leading-tight" style={{ color: ICE }}>BoostBoard</h3>
              <p className="text-base leading-relaxed" style={{ color: ICE_50 }}>
                Enjoy Betr boosted slips? Our tool spots all discrepancies for alternate lines across DFS apps.
              </p>
            </div>
            <div className="flex-1 flex justify-center items-start">
              <div style={{ backgroundColor: CARD_BG, border: `1px solid ${ICE_10}`, borderRadius: "16px" }} className="p-12 flex items-center justify-center w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/boostboard-rocket.png" alt="BoostBoard" style={{ width: 80, height: 80, objectFit: "contain", transform: "scale(3.6)" }} />
              </div>
            </div>
          </div>

          {/* Row 2 — icon left, text right */}
          <div ref={fadeRow2} className="fade-in-section flex flex-col md:flex-row-reverse items-start gap-8 md:gap-36">
            <div className="flex-1">
              <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: TEAL }}>Spot the edge</p>
              <h3 className="text-2xl md:text-3xl font-black mb-4 leading-tight" style={{ color: ICE }}>Spot the discrepancy instantly</h3>
              <p className="text-base leading-relaxed" style={{ color: ICE_50 }}>
                Compare props across DFS apps against the rest of the market.
              </p>
            </div>
            <div className="flex-1 flex justify-center items-start">
              <div style={{ backgroundColor: CARD_BG, border: `1px solid ${ICE_10}`, borderRadius: "16px" }} className="p-12 flex items-center justify-center w-full">
                <svg width="80" height="80" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#00c9a7"/>
                      <stop offset="100%" stopColor="#00b4d8"/>
                    </linearGradient>
                  </defs>
                  <circle cx="11" cy="11" r="8" stroke="url(#g1)" strokeWidth="2.5"/>
                  <line x1="18.5" y1="18.5" x2="21.5" y2="21.5" stroke="url(#g1)" strokeWidth="2.5"/>
                  <line x1="7.5" y1="11" x2="14.5" y2="11" stroke="url(#g1)" strokeWidth="2"/>
                  <line x1="11" y1="7.5" x2="11" y2="14.5" stroke="url(#g1)" strokeWidth="2"/>
                </svg>
              </div>
            </div>
          </div>

          {/* Row 3 — text left, icon right */}
          <div ref={fadeRow3} className="fade-in-section flex flex-col md:flex-row items-start gap-8 md:gap-36">
            <div className="flex-1">
              <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: TEAL }}>Always live</p>
              <h3 className="text-2xl md:text-3xl font-black mb-4 leading-tight" style={{ color: ICE }}>Real-time odds feed</h3>
              <p className="text-base leading-relaxed" style={{ color: ICE_50 }}>
                Lines move fast -- our feed updates continuously so you don&apos;t miss out on value.
              </p>
            </div>
            <div className="flex-1 flex justify-center items-start">
              <div style={{ backgroundColor: CARD_BG, border: `1px solid ${ICE_10}`, borderRadius: "16px" }} className="p-12 flex items-center justify-center w-full">
                <svg width="80" height="80" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <defs>
                    <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#00c9a7"/>
                      <stop offset="100%" stopColor="#00b4d8"/>
                    </linearGradient>
                  </defs>
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="url(#g2)" strokeWidth="2" fill="url(#g2)" fillOpacity="0.25"/>
                </svg>
              </div>
            </div>
          </div>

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
