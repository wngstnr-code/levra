import { external, tokens } from "@levra/shared/addresses";
import { lensAbi, morphoAbi } from "@levra/shared/abis";
import { quoteCloseResponse, quoteOpenResponse, type QuoteCloseResponse, type QuoteOpenResponse } from "@levra/shared/api";
import { monadDeployment } from "@levra/shared/deployments/monad";
import { listMarkets, monadChainlinkStocks, type MonadChainlinkSymbol } from "@levra/shared/markets";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pino from "pino";
import {
  createPublicClient,
  createWalletClient,
  decodeFunctionData,
  encodeFunctionData,
  erc20Abi,
  http,
  parseAbi,
  toHex,
  type Address,
  type Hex,
  type PublicClient,
} from "viem";
import { monad } from "viem/chains";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { createChainReader } from "../src/chain/reader";
import { allowedProviders, routeForRouter, swapProviders } from "../src/chain/swap";
import { createForkClient, deal } from "./fork-helpers";

/**
 * BE-103: long and short quotes on Monad's Chainlink markets (D-121), executed on an anvil fork of Monad mainnet.
 * Start `anvil --fork-url https://rpc.monad.xyz --block-time 1` and run with MONAD_FORK_RPC_URL (MONAD_FORK_STOCK picks
 * one stock, all four by default). Until the SC-90 timelock batch runs onchain, the test plays its calls as the
 * timelock, without moving time, so the feeds stay fresh. The feeds stop on the fork, and an open needs a feed younger
 * than the market's maxOracleAge, so run it soon after starting anvil, outside the weekly close. KyberSwap routes from
 * the live chain: a buy through Kuru's order book reverts once the fork's book is a few minutes behind (seen on 3
 * December 2026, while the same calldata passed on the live node), so a fresh fork matters for the longs too.
 */
const forkUrl = process.env.MONAD_FORK_RPC_URL;
const FORK_REQUEST_TIMEOUT_MS = 120_000;
const forkTransport = () => http(forkUrl ?? "http://127.0.0.1:8545", { timeout: FORK_REQUEST_TIMEOUT_MS, retryCount: 2 });
const client = createPublicClient({ chain: monad, batch: { multicall: true }, transport: forkTransport() }) as PublicClient;
const wallet = createWalletClient({ transport: forkTransport() });
const chain = createForkClient(forkUrl ?? "http://127.0.0.1:8545");
const morpho = external.morpho;
const usdc = tokens.USDC.address;
const router = monadDeployment.router;
const USER = "0x00000000000000000000000000000000ce751d06" as Address;
const LENDER = "0x00000000000000000000000000000000ce751d07" as Address;
/** Holds most of every wrapped xStock on Monad (read on 3 December 2026); the short markets borrow the stock. */
const STOCK_HOLDER = "0x188d586ddcf52439676ca21a244753fa19f9ea8e" as Address;
const MARGIN = 100_000_000n;
const SLIPPAGE_BPS = 100;
const HOOK_TIMEOUT_MS = 180_000;

const executeFile = fileURLToPath(new URL("../../../contracts/deployments/monad-sc90-execute.json", import.meta.url));
const timelockAbi = parseAbi(["function executeBatch(address[] targets, uint256[] values, bytes[] payloads, bytes32 predecessor, bytes32 salt)"]);

/** Market ids Lens lists as enabled, lower case. */
const enabledMarkets = async () =>
  new Set((await client.readContract({ address: monadDeployment.lens, abi: lensAbi, functionName: "getMarkets" })).filter((v) => v.enabled).map((v) => v.marketId.toLowerCase()));
const rpc = (method: string, params: unknown[]) => client.request({ method: method as never, params: params as never });
const bps = (got: bigint, want: bigint) => (want === 0n ? 0 : Number(((got - want) * 10_000n) / want));
const balance = (token: Address, who: Address) => client.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [who] });
const erc20 = (functionName: "transfer" | "approve", to: Address, amount: bigint) => encodeFunctionData({ abi: erc20Abi, functionName, args: [to, amount] });

async function send(from: Address, to: Address, data: Hex, gas = 3_000_000n): Promise<bigint> {
  await rpc("anvil_impersonateAccount", [from]);
  await rpc("anvil_setBalance", [from, toHex(10n ** 21n)]);
  const hash = await wallet.sendTransaction({ account: from, to, data, gas, chain: null });
  const receipt = await client.waitForTransactionReceipt({ hash, timeout: FORK_REQUEST_TIMEOUT_MS });
  if (receipt.status !== "success") {
    const reason = await client.call({ account: from, to, data, gas, blockNumber: receipt.blockNumber - 1n }).then(
      () => "no revert on replay",
      (err: Error) => err.message.split("\n").filter((l) => l.trim()).slice(0, 4).join(" | "),
    );
    throw new Error(`call to ${to} from ${from} reverted: ${reason}`);
  }
  return receipt.gasUsed;
}

/** Plays the SC-90 batch as the timelock, unless it already ran onchain. */
async function enableChainlinkMarkets() {
  const [tx] = (JSON.parse(readFileSync(executeFile, "utf8")) as { transactions: { to: Address; data: Hex }[] }).transactions;
  const { args } = decodeFunctionData({ abi: timelockAbi, data: tx!.data });
  const [targets, , payloads] = args;
  for (let i = 0; i < targets.length; i++) await send(tx!.to, targets[i]!, payloads[i]!, 1_000_000n);
}

async function supply(marketId: Hex, amount: bigint) {
  const p = await client.readContract({ address: morpho, abi: morphoAbi, functionName: "idToMarketParams", args: [marketId] });
  if (p.loanToken === usdc) await deal(chain, usdc, LENDER, amount);
  else await send(STOCK_HOLDER, p.loanToken, erc20("transfer", LENDER, amount));
  await send(LENDER, p.loanToken, erc20("approve", morpho, amount));
  await send(LENDER, morpho, encodeFunctionData({ abi: morphoAbi, functionName: "supply", args: [p, amount, 0n, LENDER, "0x"] }));
}

describe.skipIf(!forkUrl)("Monad Chainlink quotes executed on a fork (BE-103)", async () => {
  const picked = process.env.MONAD_FORK_STOCK as MonadChainlinkSymbol | undefined;
  const stocks = picked ? [monadChainlinkStocks[picked]] : Object.values(monadChainlinkStocks);
  const open = listMarkets(monadDeployment).filter((m) => !m.closeOnly);
  const list = forkUrl ? swapProviders(143, client, { kyberClientId: "levra" }) : [];
  const app = createApp({
    logger: pino({ level: "silent" }),
    reader: createChainReader(client, monadDeployment),
    swap: routeForRouter(client, router, list) ?? undefined,
    events: { forUser: async () => [] },
  });

  async function request<T>(path: string, body: unknown, parse: (b: unknown) => T): Promise<T> {
    const res = await app.request(`/v1/143${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json();
    if (res.status !== 200) throw new Error(`${path} answered ${res.status}: ${JSON.stringify(json)}`);
    return parse(json);
  }

  beforeAll(async () => {
    if (!(await enabledMarkets()).has(open[0]!.marketId.toLowerCase())) await enableChainlinkMarkets();
  }, HOOK_TIMEOUT_MS * 2);

  let snapshot: Hex;
  beforeEach(async () => {
    snapshot = (await rpc("evm_snapshot", [])) as Hex;
  }, HOOK_TIMEOUT_MS);
  afterEach(async () => {
    await rpc("evm_revert", [snapshot]);
  }, HOOK_TIMEOUT_MS);

  it("enables the eight Chainlink markets and the router accepts KyberSwap", { timeout: 60_000 }, async () => {
    expect(open).toHaveLength(8);
    const enabled = await enabledMarkets();
    expect(open.every((m) => enabled.has(m.marketId.toLowerCase()))).toBe(true);
    // The Anchored markets no longer open (D-121).
    expect(listMarkets(monadDeployment).filter((m) => m.closeOnly).some((m) => enabled.has(m.marketId.toLowerCase()))).toBe(false);
    expect((await allowedProviders(client, router, list)).map((p) => p.name)).toContain("kyberswap");
  });

  const cases = [
    { side: "long" as const, leverageE2: 150, liquidity: 1_000_000_000n },
    // A short borrows the stock, so its market needs stock supplied: two wrapped shares (18 decimals).
    { side: "short" as const, leverageE2: 70, liquidity: 2n * 10n ** 18n },
  ];

  for (const stock of stocks) {
    for (const c of cases) {
      it(`opens and closes a ${stock.symbol} ${c.side} at the quoted amounts`, { timeout: 300_000 }, async () => {
        const market = open.find((m) => m.symbol === stock.symbol && m.side === c.side)!;
        await supply(market.marketId as Hex, c.liquidity);
        await deal(chain, usdc, USER, MARGIN * 3n);
        await send(USER, usdc, erc20("approve", router, MARGIN * 3n));
        const authorized = await client.readContract({ address: morpho, abi: morphoAbi, functionName: "isAuthorized", args: [USER, router] });
        if (!authorized) await send(USER, morpho, encodeFunctionData({ abi: morphoAbi, functionName: "setAuthorization", args: [router, true] }));

        const openBody = { user: USER, symbol: stock.symbol, side: c.side, marginRaw: MARGIN.toString(), leverageE2: c.leverageE2, slippageBps: SLIPPAGE_BPS };
        const quoted: QuoteOpenResponse = await request("/quote/open", openBody, quoteOpenResponse.parse);
        expect(quoted.requirements.every((r) => r.satisfied)).toBe(true);
        expect(quoted.warnings.filter((w) => w.severity === "block")).toEqual([]);
        const openGas = await send(USER, quoted.tx.to, quoted.tx.data, BigInt(quoted.tx.gasLimit));

        const pos = await client.readContract({ address: morpho, abi: morphoAbi, functionName: "position", args: [market.marketId as Hex, USER] });
        const preview = BigInt(quoted.preview.collateralRaw);
        console.log(`${stock.symbol} ${c.side} open: collateral ${pos.collateral} vs preview ${preview} (${bps(pos.collateral, preview)} bps), gas ${openGas} of ${quoted.tx.gasLimit}`);
        expect(pos.borrowShares > 0n).toBe(true);
        expect(pos.collateral * 10_000n >= preview * BigInt(10_000 - SLIPPAGE_BPS)).toBe(true);

        const closeBody = { user: USER, marketId: market.marketId, fractionWad: (10n ** 18n).toString(), slippageBps: SLIPPAGE_BPS };
        const close: QuoteCloseResponse = await request("/quote/close", closeBody, quoteCloseResponse.parse);
        expect(close.warnings.filter((w) => w.severity === "block")).toEqual([]);
        const before = await balance(usdc, USER);
        const closeGas = await send(USER, close.tx.to, close.tx.data, BigInt(close.tx.gasLimit));
        const returned = (await balance(usdc, USER)) - before;
        const expected = BigInt(close.preview.returnedRaw);
        console.log(`${stock.symbol} ${c.side} close: returned ${returned} vs preview ${expected} (${bps(returned, expected)} bps), fees ${quoted.preview.feeRaw} + ${close.preview.feeRaw}, gas ${closeGas} of ${close.tx.gasLimit}`);

        const after = await client.readContract({ address: morpho, abi: morphoAbi, functionName: "position", args: [market.marketId as Hex, USER] });
        expect([after.borrowShares, after.collateral]).toEqual([0n, 0n]);
        expect(returned * 10_000n >= expected * BigInt(10_000 - SLIPPAGE_BPS)).toBe(true);
        // The router ends every transaction with nothing (08).
        expect([await balance(usdc, router), await balance(stock.token, router)]).toEqual([0n, 0n]);
      });
    }
  }
});
