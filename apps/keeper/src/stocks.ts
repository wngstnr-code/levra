import type { Deployment } from "@levra/shared/deployments";
import { listMarkets, type AnyStock, type ChainlinkStock, type MarketInfo } from "@levra/shared/markets";

export const isChainlinkStock = (stock: AnyStock): stock is ChainlinkStock => "priceFeed" in stock;

/** The `price_id` a stock's rows carry in `oracle_updates`: the Anchored price id, or the Chainlink feed in lower case. */
export const oracleSourceId = (stock: AnyStock): string => (isChainlinkStock(stock) ? stock.priceFeed : stock.priceId).toLowerCase();

/** Every market of a deployment with its stock, by market id in lower case. */
export function marketsById(deployment: Deployment): Map<string, MarketInfo> {
  return new Map(listMarkets(deployment).map((m) => [m.marketId.toLowerCase(), m]));
}

/** The stock of one deployed market, matched by its token, so two stocks with one symbol stay apart (D-121). */
export function stockOf(deployment: Deployment): (market: { marketId: string; symbol: string }) => AnyStock {
  const byId = marketsById(deployment);
  return (market) => {
    const info = byId.get(market.marketId.toLowerCase());
    if (!info) throw new Error(`${market.symbol} market ${market.marketId} is not in the deployment`);
    return info.stock;
  };
}

/** The stocks of the markets that take new positions, one per symbol; a close-only market (D-121) is left out. */
export function openStocks(deployment: Deployment): AnyStock[] {
  const out = new Map<string, AnyStock>();
  for (const m of listMarkets(deployment)) if (!m.closeOnly) out.set(m.symbol, m.stock);
  return [...out.values()];
}
