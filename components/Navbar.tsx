"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICE = "#BAE6FD";
const ICE_50 = "rgba(186, 230, 253, 0.5)";
const ICE_10 = "rgba(186, 230, 253, 0.1)";
const CARD_BG = "#0a1a22";

const navLinks = [
  { label: "Home",        href: "/" },
  { label: "Feed",        href: "/dashboard" },
  { label: "Leaderboard", href: "/leaderboard" },
  { label: "How it works", href: "/#features" },
  { label: "FAQ",         href: "/#waitlist" },
];

export function Logo() {
  return (
    <span style={{ fontWeight: 900, letterSpacing: "-0.01em", lineHeight: 1 }}>
      <span style={{ color: ICE }}>Slope</span>
      <span style={{ color: ICE, opacity: 0.45 }}>Surge</span>
    </span>
  );
}

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav
      style={{
        backgroundColor: CARD_BG,
        borderBottom: `1px solid ${ICE_10}`,
        position: "sticky",
        top: 0,
        zIndex: 50,
      }}
      className="px-6 py-4"
    >
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-6">
        {/* LEFT — Logo */}
        <Link href="/">
          <Logo />
        </Link>

        {/* CENTER — Nav links (hidden on mobile) */}
        <div className="hidden md:flex items-center gap-7">
          {navLinks.map(link => (
            <Link
              key={link.label}
              href={link.href}
              className="text-sm font-semibold transition-opacity hover:opacity-75"
              style={{ color: pathname === link.href ? ICE : ICE_50 }}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* RIGHT — Actions */}
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-sm font-semibold transition-opacity hover:opacity-75"
            style={{ color: ICE_50 }}
          >
            Log in
          </Link>
          <Link
            href="/signup"
            style={{
              backgroundColor: ICE,
              color: CARD_BG,
              borderRadius: "6px",
            }}
            className="px-4 py-2 text-sm font-bold transition-opacity hover:opacity-85"
          >
            Get Access
          </Link>
        </div>
      </div>
    </nav>
  );
}
