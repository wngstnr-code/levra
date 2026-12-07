import type { WebChain } from "./chains";

/**
 * Official logos, served from `public/`. Networks: Base's brand kit, Monad's media kit, and the X Layer mark from
 * OKX's explorer. Stocks: xStocks' own token logos (Backed), used only where the token is an xStock, that is the
 * wrapped xStocks on Monad and X Layer; Base's Coinbase stocks and the old Anchored tokens keep the letter mark.
 */
export const chainLogo: Record<WebChain["slug"], string> = { monad: "/chains/monad.svg", base: "/chains/base.svg", xlayer: "/chains/xlayer.png" };

const XSTOCK_LOGOS = new Set(["QQQ", "NVDA", "SPY", "TSLA", "GOOGL"]);

export function stockLogo(chain: Pick<WebChain, "slug">, symbol: string): string | null {
  if (chain.slug === "base" || !XSTOCK_LOGOS.has(symbol)) return null;
  return `/tokens/${symbol}.png`;
}
