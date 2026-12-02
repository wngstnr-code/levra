import { z } from "zod";
import {
  address,
  bytes32,
  leverageE2,
  priceE8,
  rawAmount,
  sideName,
  signedBps,
  symbol,
  unixSeconds,
  usdRaw,
  wad,
} from "./primitives";
import { sessionInfo } from "./session";

export const market = z.object({
  symbol,
  name: z.string(),
  stockToken: address,
  side: sideName,
  marketId: bytes32,
  collateralToken: address,
  loanToken: address,
  enabled: z.boolean(),

  oraclePriceE8: priceE8,
  oracleFeedUpdatedAt: unixSeconds,
  oraclePublishedAt: unixSeconds,
  oracleStale: z.boolean(),
  dexMidPriceE8: priceE8.nullable(),
  dexDeviationBps: signedBps.nullable(),

  lltvWad: wad,
  softLtvOpenWad: wad,
  softLtvClosedWad: wad,
  currentSoftLtvWad: wad,
  maxLeverageE2: leverageE2,
  maxPositionUsdRaw: usdRaw,

  totalSupplyRaw: rawAmount,
  totalBorrowRaw: rawAmount,
  availableLiquidityRaw: rawAmount,
  utilizationWad: wad,
  borrowApyWad: wad,
  supplyApyWad: wad,

  // BE-70. The API always sends these three; they are optional here so code written against the Monad-only shape
  // still compiles until the web app reads them (FE-70).
  /** Chainlink on every chain; Anchored only on the close-only Monad markets (D-121). */
  oracleKind: z.enum(["anchored", "chainlink"]).optional(),
  /** B20 tokens on Base: the token's `uiMultiplier()`; share units shown = raw amount times this. Null elsewhere. */
  uiMultiplierWad: wad.nullable().optional(),
  /** The issuer paused the stock token. False where the chain has no pause flag. */
  tokenPaused: z.boolean().optional(),
  /**
   * BE-75. Issuer controls the team monitor sees blocking this market now, one plain sentence each: a pause of this stock,
   * or a pause or blocklist that covers the whole chain (USDC, Morpho, our router). Empty when none; opening, closing or
   * liquidating may fail while it is not. Optional until the web app reads it.
   */
  haltReasons: z.array(z.string()).optional(),
  /**
   * BE-104. Kept for closes and history only: a newer market took over its stock (D-121, the Anchored markets on
   * Monad). Hide it from the list of markets to open, but keep it wherever a user has a position in it. Set from the
   * deployment file, so it is true before the timelock disables opening onchain. Optional until the web app reads it.
   */
  closeOnly: z.boolean().optional(),
});
export type Market = z.infer<typeof market>;

export const marketsResponse = z.object({
  session: sessionInfo,
  markets: z.array(market),
});
export type MarketsResponse = z.infer<typeof marketsResponse>;

export const depthPoint = z.object({
  direction: z.enum(["buy", "sell"]),
  sizeUsdRaw: usdRaw,
  priceImpactBps: signedBps,
  deviationBps: signedBps,
  measuredAt: unixSeconds,
});
export type DepthPoint = z.infer<typeof depthPoint>;

export const ratePoint = z.object({
  marketId: bytes32,
  timestamp: unixSeconds,
  borrowApyWad: wad,
  supplyApyWad: wad,
  utilizationWad: wad,
});
export type RatePoint = z.infer<typeof ratePoint>;

export const deviationPoint = z.object({
  timestamp: unixSeconds,
  oraclePriceE8: priceE8,
  dexMidPriceE8: priceE8,
  deviationBps: signedBps,
});
export type DeviationPoint = z.infer<typeof deviationPoint>;

export const marketDetail = z.object({
  symbol,
  name: z.string(),
  stockToken: address,
  session: sessionInfo,
  markets: z.array(market),
  depth: z.array(depthPoint),
  rateHistory: z.array(ratePoint),
  deviationHistory: z.array(deviationPoint),
});
export type MarketDetail = z.infer<typeof marketDetail>;

export const priceRange = z.enum(["1D", "1W", "1M"]);
export type PriceRange = z.infer<typeof priceRange>;

export const priceHistoryQuery = z.object({ range: priceRange });
export type PriceHistoryQuery = z.infer<typeof priceHistoryQuery>;

export const pricePoint = z.object({
  timestamp: unixSeconds,
  oraclePriceE8: priceE8,
});
export type PricePoint = z.infer<typeof pricePoint>;

export const priceHistoryResponse = z.object({
  symbol,
  range: priceRange,
  points: z.array(pricePoint),
});
export type PriceHistoryResponse = z.infer<typeof priceHistoryResponse>;
