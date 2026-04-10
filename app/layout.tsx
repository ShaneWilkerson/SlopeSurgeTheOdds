import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "SlopeSurge — Ride the slope. Own the surge.",
  description:
    "Find value in DFS props using math. SlopeSurge compares DFS lines from PrizePicks, Underdog, Betr, Dabble, and DraftKings against weighted sharp sportsbook consensus to surface the best edges in real time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        style={{ backgroundColor: "#0f2a35" }}
      >
        {children}
      </body>
    </html>
  );
}
