"use client";

import { cn } from "@/lib/cn";
import { stockLogo } from "@/lib/logos";
import { useChain } from "@/lib/useChain";
import { stockTone, toneBg } from "@/lib/tones";

/** A round mark for a stock: its official xStocks logo where it is one, otherwise a letter in its own pastel. On a pastel card it turns ink so it stays visible. */
export function TokenIcon({ symbol, size = 40, inverted = false, className }: { symbol: string; size?: number; inverted?: boolean; className?: string }) {
  const logo = stockLogo(useChain(), symbol);
  if (logo)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logo} alt="" aria-hidden width={size} height={size} className={cn("shrink-0 rounded-full", className)} style={{ width: size, height: size }} />
    );
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-bold", inverted ? "bg-ink text-on-ink" : cn(toneBg[stockTone(symbol)], "text-ink"), className)}
    >
      {symbol.slice(0, 1)}
    </span>
  );
}
