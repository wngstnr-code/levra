import { describe, expect, it } from "vitest";
import { chainPath, defaultChain, deployedMarketOn, listedStocks, stockOn, stockSymbolOf, webChainById, webChainBySlug, webChains } from "./chains";

describe("web chains", () => {
  it("offers only chains with a deployment, Monad first", () => {
    expect(webChains.length).toBeGreaterThan(0);
    expect(webChains[0]!.slug).toBe("monad");
    for (const c of webChains) expect(c.deployment.chainId).toBe(c.id);
  });

  it("defaults to the shared default chain", () => {
    expect(defaultChain.id).toBe(143);
  });

  it("finds chains by slug and id, and nothing for unknown ones", () => {
    expect(webChainBySlug("monad")?.id).toBe(143);
    expect(webChainBySlug("nowhere")).toBeUndefined();
    expect(webChainById(1)).toBeUndefined();
  });

  it("reads stocks and markets from the chain's own lists", () => {
    const base = webChainBySlug("base")!;
    expect(stockOn(base, "META")?.tokenSymbol).toBe("METAc");
    expect(stockOn(base, "NOPE")).toBeNull();
  });

  it("offers only the markets that take new positions, and keeps the old ones for closes (D-121)", () => {
    const monad = webChainBySlug("monad")!;
    expect(listedStocks(monad).map((s) => s.symbol)).toEqual(["QQQ", "NVDA", "SPY", "TSLA"]);
    expect(stockOn(monad, "QQQ")?.tokenSymbol).toBe("wQQQx");
    const open = deployedMarketOn(monad, "QQQ", "long")!;
    expect(open.closeOnly).toBe(false);
    const old = monad.markets.find((m) => m.symbol === "QQQ" && m.side === "long" && m.closeOnly)!;
    expect(stockOn(monad, "QQQ", old.marketId)?.tokenSymbol).toBe("aQQQ");
    expect(stockOn(monad, "QQQ", open.marketId)?.tokenSymbol).toBe("wQQQx");
    expect(deployedMarketOn(monad, "HOOD", "long")).toBeNull();
    expect(stockOn(monad, "HOOD")?.tokenSymbol).toBe("aHOOD");
    expect(stockSymbolOf(monad, "aQQQ")).toBe("QQQ");
  });

  it("finds the stock behind every listed token on each chain", () => {
    for (const c of webChains) for (const s of listedStocks(c)) expect(stockSymbolOf(c, s.tokenSymbol)).toBe(s.symbol);
    expect(stockSymbolOf(webChainBySlug("base")!, "METAc")).toBe("META");
    expect(stockSymbolOf(webChainBySlug("monad")!, "USDC")).toBe("USDC");
  });

  it("puts the chain slug in front of a path", () => {
    expect(chainPath({ slug: "base" }, "/markets")).toBe("/base/markets");
    expect(chainPath({ slug: "monad" }, "trade?symbol=QQQ")).toBe("/monad/trade?symbol=QQQ");
  });
});
