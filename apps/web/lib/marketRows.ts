import { hasNoPrice } from "./marketState";
import type { Market, SessionName } from "@levra/shared/api";
import type { AnyStock } from "@levra/shared/markets";

export type OracleSnapshot = { priceE8: bigint; feedUpdatedAt: number; session: SessionName };

export type MarketRow = {
  stock: AnyStock;
  priceE8: bigint | null;
  feedUpdatedAt: number | null;
  session: SessionName | null;
  stale: boolean;
  deviationBps: number | null;
  long: Market | null;
  short: Market | null;
};

/** Joins the service's markets with direct oracle reads. The service wins when it has an answer. */
export function buildMarketRows(stocks: AnyStock[], apiMarkets: Market[] | undefined, oracle: Partial<Record<string, OracleSnapshot>>): MarketRow[] {
  return stocks.map((stock) => {
    const long = apiMarkets?.find((m) => m.symbol === stock.symbol && m.side === "long" && !m.closeOnly) ?? null;
    const short = apiMarkets?.find((m) => m.symbol === stock.symbol && m.side === "short" && !m.closeOnly) ?? null;
    const lead = long ?? short;
    const snap = oracle[stock.symbol];
    return {
      stock,
      priceE8: lead && !hasNoPrice(lead.oraclePriceE8) ? BigInt(lead.oraclePriceE8) : (snap?.priceE8 || null),
      feedUpdatedAt: lead ? lead.oracleFeedUpdatedAt : (snap?.feedUpdatedAt ?? null),
      session: snap?.session ?? null,
      stale: lead?.oracleStale ?? false,
      deviationBps: lead?.dexDeviationBps ?? null,
      long,
      short,
    };
  });
}
