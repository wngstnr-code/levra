import { tokens } from "@levra/shared/addresses";
import { parseDeployment, type Deployment } from "@levra/shared/deployments";
import { monadChainlinkStocks, stocks } from "@levra/shared/markets";
import pino from "pino";
import type { Account, Chain, PublicClient, Transport, WalletClient } from "viem";
import { describe, expect, it } from "vitest";
import { readGates } from "../src/monitor/gates";
import { createOracleAgePoster } from "../src/oracle/age-poster";
import { isChainlinkStock, openStocks, oracleSourceId, stockOf } from "../src/stocks";

const id = (n: number) => `0x${n.toString(16).padStart(64, "0")}` as const;
const oracle = (n: number) => `0x${n.toString(16).padStart(40, "0")}` as const;
const long = (symbol: string, n: number, token: `0x${string}`) => ({ symbol, side: "long", marketId: id(n), oracle: oracle(n), collateralToken: token, loanToken: tokens.USDC.address, lltv: "770000000000000000" });

/** Monad after D-121: the Anchored QQQ and HOOD markets, then the Chainlink QQQ and NVDA markets. */
const monad: Deployment = parseDeployment({
  chainId: 143,
  block: 1,
  router: oracle(900),
  riskManager: oracle(901),
  lens: oracle(902),
  markets: [long("QQQ", 1, tokens.aQQQ.address), long("HOOD", 2, tokens.aHOOD.address), long("QQQ", 3, monadChainlinkStocks.QQQ.token), long("NVDA", 4, monadChainlinkStocks.NVDA.token)],
});

describe("Monad stocks after D-121", () => {
  it("finds each market's stock by its token, so the two QQQ markets stay apart", () => {
    const of = stockOf(monad);
    expect(of(monad.markets[0]!).tokenSymbol).toBe("aQQQ");
    expect(of(monad.markets[2]!).tokenSymbol).toBe("wQQQx");
    expect(of(monad.markets[3]!).tokenSymbol).toBe("wNVDAx");
    expect(() => of({ marketId: id(99), symbol: "TSLA" })).toThrow(/not in the deployment/);
  });

  it("lists the stocks that take new positions: only the wrapped xStocks, since every Anchored market is close-only", () => {
    expect(openStocks(monad).map((s) => s.tokenSymbol)).toEqual(["wQQQx", "wNVDAx"]);
  });

  it("names the oracle rows of a stock by its feed or its Anchored price id, in lower case", () => {
    expect(isChainlinkStock(monadChainlinkStocks.QQQ)).toBe(true);
    expect(isChainlinkStock(stocks.QQQ)).toBe(false);
    expect(oracleSourceId(monadChainlinkStocks.QQQ)).toBe(monadChainlinkStocks.QQQ.priceFeed.toLowerCase());
    expect(oracleSourceId(stocks.QQQ)).toBe(stocks.QQQ.priceId.toLowerCase());
  });
});

describe("oracle age poster after D-121", () => {
  it("moves the Anchored markets only, from Anchored data only, and leaves the Chainlink markets to the owner", async () => {
    const asked: string[] = [];
    let sources: readonly string[] = [];
    const client = {
      readContract: async ({ functionName, args }: { functionName: string; args?: readonly unknown[] }) => {
        if (functionName === "oracleAgePoster") return oracle(7);
        asked.push(`${functionName}:${String(args?.[0])}`);
        return functionName === "config" ? { maxOracleAge: 600 } : [300, 3_600];
      },
    } as unknown as PublicClient;
    const wallet = { account: { address: oracle(7) } } as unknown as WalletClient<Transport, Chain, Account>;
    const job = createOracleAgePoster({
      client,
      wallet,
      deployment: monad,
      proposals: async (_db, _chain, s) => {
        sources = s;
        return new Map();
      },
    });
    const out = (await job.run({ db: {} as never, chainId: 143, logger: pino({ level: "silent" }), signal: new AbortController().signal })) as { markets: { symbol: string }[] };
    expect(out.markets.map((m) => m.symbol)).toEqual(["QQQ", "HOOD"]);
    expect(asked.some((a) => a.endsWith(id(3))) || asked.some((a) => a.endsWith(id(4)))).toBe(false);
    expect([...sources].sort()).toEqual([stocks.HOOD.priceId, stocks.QQQ.priceId].map((p) => p.toLowerCase()).sort());
  });
});

describe("issuer controls on Monad after D-121", () => {
  it("watches the wrapped xStocks and the xStock under each, beside Anchored's denylist", async () => {
    const calls: { address: string; functionName: string }[][] = [];
    const client = {
      multicall: async ({ contracts }: { contracts: { address: string; functionName: string }[] }) => {
        calls.push(contracts);
        return contracts.map((c) => ({ status: "success", result: c.functionName === "asset" ? oracle(500) : false }));
      },
    } as unknown as PublicClient;
    const gates = await readGates(client, 143, monad);
    const keys = gates.map((g) => g.key);
    for (const s of Object.values(monadChainlinkStocks)) {
      expect(keys).toContain(`gate:xstock-paused:${s.symbol}`);
      expect(keys).toContain(`gate:xstock-paused:${s.symbol}x`);
    }
    expect(keys).toContain("gate:anchored-denylist:Morpho");
    expect(keys).toContain("gate:usdc-paused");
    expect(gates.every((g) => g.blocked === false)).toBe(true);
  });
});
