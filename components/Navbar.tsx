"use client";

import Link from "next/link";

const PAGE_BG = "#0b0f19";
const ICE_10  = "rgba(255, 255, 255, 0.07)";

export function Logo() {
  return (
    <span style={{ fontWeight: 900, letterSpacing: "-0.01em", lineHeight: 1 }}>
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

export default function Navbar() {
  return (
    <nav
      style={{
        backgroundColor: PAGE_BG,
        borderBottom: `1px solid ${ICE_10}`,
        position: "sticky",
        top: 0,
        zIndex: 50,
      }}
      className="px-6 py-4"
    >
      <div className="flex items-center justify-between w-full">
        <Link href="/"><Logo /></Link>
        <a
          href="#waitlist"
          style={{
            background: "linear-gradient(to right, #00c9a7, #00b4d8)",
            color: PAGE_BG,
            borderRadius: "6px",
          }}
          className="px-4 py-2 text-sm font-bold transition-opacity hover:opacity-85"
        >
          Get Access
        </a>
      </div>
    </nav>
  );
}
