"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGE_BG = "#0b0f19";
const ICE_10  = "rgba(255, 255, 255, 0.07)";
const ICE_50  = "rgba(255, 255, 255, 0.5)";
const TEAL    = "#00c9a7";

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

const NAV_LINKS = [
  { href: "/optimizer",  label: "Optimizer"  },
  { href: "/boostboard", label: "BoostBoard" },
];

export default function Navbar() {
  const pathname = usePathname();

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
      <div className="flex items-center gap-8 w-full">
        <Link href="/"><Logo /></Link>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                style={{
                  color:       active ? TEAL : ICE_50,
                  fontWeight:  active ? 700  : 500,
                  fontSize:    "0.875rem",
                }}
                className="transition-colors hover:opacity-85"
              >
                {label}
              </Link>
            );
          })}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3 ml-auto">
          <Link
            href="/login"
            style={{ color: ICE_50, fontSize: "0.875rem", fontWeight: 500 }}
            className="hidden md:block transition-opacity hover:opacity-75"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            style={{
              background: "linear-gradient(to right, #00c9a7, #00b4d8)",
              color: PAGE_BG,
              borderRadius: "6px",
            }}
            className="px-4 py-2 text-sm font-bold transition-opacity hover:opacity-85"
          >
            Sign Up
          </Link>
        </div>
      </div>
    </nav>
  );
}
