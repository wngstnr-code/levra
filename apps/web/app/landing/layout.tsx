import type { Metadata } from "next";
import { DM_Mono, DM_Sans, Inter_Tight, League_Gothic, Press_Start_2P } from "next/font/google";
import "./landing.css";

const league = League_Gothic({ subsets: ["latin"], variable: "--font-league", display: "swap" });
const display = Inter_Tight({ subsets: ["latin"], weight: ["800"], variable: "--font-display", display: "swap" });
const pixel = Press_Start_2P({ subsets: ["latin"], weight: ["400"], variable: "--font-pixel", display: "swap" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const dmMono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-dm-mono", display: "swap" });

export const metadata: Metadata = { title: "Levra · Leverage on tokenized stocks" };

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${league.variable} ${display.variable} ${pixel.variable} ${dmSans.variable} ${dmMono.variable} min-h-screen overflow-x-clip font-[family-name:var(--font-dm-sans)] text-white cursor-[url(/cursor/default.svg)_28_28,auto]`}>
      {children}
    </div>
  );
}
