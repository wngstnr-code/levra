import { monadChainlinkStocks, stocks } from "@levra/shared/markets";
import { describe, expect, it } from "vitest";
import type { MarketState } from "../src/chain/reader";
import { openMarket } from "../src/quotes/common";

const market = (stock: MarketState["info"]["stock"], side: "long" | "short", closeOnly: boolean, n: number) =>
  ({ info: { symbol: stock.symbol, side, marketId: `0x${n.toString(16).padStart(64, "0")}`, stock, closeOnly } }) as unknown as MarketState;

describe("the market a new position opens on (D-121)", () => {
  const anchoredLong = market(stocks.QQQ, "long", true, 1);
  const anchoredShort = market(stocks.QQQ, "short", true, 2);
  const chainlinkLong = market(monadChainlinkStocks.QQQ, "long", false, 3);
  const chainlinkShort = market(monadChainlinkStocks.QQQ, "short", false, 4);
  const hood = market(stocks.HOOD, "long", true, 5);

  it("takes the Chainlink market over the Anchored one with the same symbol and side", () => {
    const all = [anchoredLong, hood, anchoredShort, chainlinkLong, chainlinkShort];
    expect(openMarket(all, "QQQ", "long")).toBe(chainlinkLong);
    expect(openMarket(all, "QQQ", "short")).toBe(chainlinkShort);
  });

  it("falls back to a close-only market, whose open the chain refuses, and finds nothing for an unknown symbol", () => {
    expect(openMarket([anchoredLong, hood], "HOOD", "long")).toBe(hood);
    expect(openMarket([anchoredLong], "QQQ", "short")).toBeUndefined();
    expect(openMarket([anchoredLong], "TSLA", "long")).toBeUndefined();
  });
});
