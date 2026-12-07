import { RelayError, relayDepositoryAbi, type RelayPin, type RelayQuote, type RelayQuoteRequest, type RelaySource, type RelayStatus } from "@levra/relay";
import { tokensByChain } from "@levra/shared/addresses";
import { bridgeChainsResponse, chainRoutes, tokenDepositPlan, tokenDepositStatusResponse } from "@levra/shared/api";
import pino from "pino";
import { decodeFunctionData, encodeFunctionData, erc20Abi, getAddress, type Address, type Hex } from "viem";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import type { ChainReader } from "../src/chain/reader";
import { createIris } from "@levra/cctp";

const user = getAddress("0x00000000000000000000000000000000000b8085");
const ARB_USDT = getAddress("0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9");
const DEPOSITORY = getAddress("0x4cD00E387622C35bDDB9b4c962C136462338BC31");
const STRANGER = getAddress("0x998d7c178A1F9607b47eA3A8e22426451b3ce707");
const REQUEST_ID: Hex = `0x${"ab".repeat(32)}`;
const pin: RelayPin = { depository: DEPOSITORY, originChainIds: new Set([42161, 1, 8453, 143, 196]) };

/** Answers with a quote that echoes the request, unless `edit` changes it. */
function fakeRelay(edit: (q: RelayQuote) => RelayQuote = (q) => q) {
  const asked: RelayQuoteRequest[] = [];
  let status: RelayStatus | null = null;
  let fail: RelayError | null = null;
  const relay: RelaySource = {
    quote: async (req) => {
      asked.push(req);
      if (fail) throw fail;
      const deposit = encodeFunctionData({ abi: relayDepositoryAbi, functionName: "depositErc20", args: [req.depositor as Address, req.inputToken as Address, req.amountRaw, `0x${"cd".repeat(32)}`] });
      return edit({
        requestId: REQUEST_ID,
        steps: [
          { id: "approve", kind: "transaction", data: { to: req.inputToken, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [DEPOSITORY, req.amountRaw] }), value: "0", chainId: req.originChainId } },
          { id: "deposit", kind: "transaction", data: { to: DEPOSITORY, data: deposit, value: "0", chainId: req.originChainId } },
        ],
        details: {
          sender: req.depositor,
          recipient: req.recipient,
          currencyIn: { currency: { chainId: req.originChainId, address: req.inputToken }, amount: req.amountRaw.toString() },
          currencyOut: { currency: { chainId: req.destinationChainId, address: req.outputToken }, amount: "9979842", minimumAmount: "9921185" },
          timeEstimate: 2,
        },
      });
    },
    status: async () => status,
  };
  return { relay, asked, setStatus: (s: RelayStatus | null) => (status = s), setFail: (e: RelayError | null) => (fail = e) };
}

const reader = (chainId: number) => ({ client: {}, deployment: { chainId, markets: [] } }) as unknown as ChainReader;
const json = (body: unknown) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const deposit = { fromChainId: 42161, inputToken: ARB_USDT, amountRaw: "10000000", depositor: user, recipient: user };
const appWith = (relay: RelaySource, otherChains = [reader(8453), reader(196)]) =>
  createApp({ logger: pino({ level: "silent" }), reader: reader(143), otherChains, tokenDeposits: { relay, pin } });

describe("token deposit routes (BE-106)", () => {
  it("is a chain route", () => {
    expect(chainRoutes).toContain("bridge/token/deposit");
  });

  it("plans a USDT deposit from Arbitrum into USDC on Base: approve, then the deposit, both checked", async () => {
    const fake = fakeRelay();
    const res = await appWith(fake.relay).request("/v1/8453/bridge/token/deposit", json(deposit));
    expect(res.status).toBe(200);
    const plan = tokenDepositPlan.parse(await res.json());
    expect(plan).toMatchObject({ requestId: REQUEST_ID, fromChainId: 42161, toChainId: 8453, inputToken: ARB_USDT, amountRaw: "10000000", expectedReceivedRaw: "9979842", minReceivedRaw: "9921185", estimatedSeconds: 2 });
    expect(plan.approve).toMatchObject({ to: ARB_USDT, token: ARB_USDT, spender: DEPOSITORY });
    expect(decodeFunctionData({ abi: erc20Abi, data: plan.approve!.data }).args).toEqual([DEPOSITORY, 10_000_000n]);
    expect(decodeFunctionData({ abi: erc20Abi, data: plan.approveReset!.data }).args).toEqual([DEPOSITORY, 0n]);
    expect(plan.deposit).toMatchObject({ to: DEPOSITORY, valueRaw: "0" });
    expect(fake.asked[0]).toMatchObject({ destinationChainId: 8453, outputToken: tokensByChain[8453].USDC.address, recipient: user, amountRaw: 10_000_000n });
  });

  it("serves every live chain, X Layer included, and Monad without a chain ID", async () => {
    const fake = fakeRelay();
    const app = appWith(fake.relay);
    expect((await app.request("/v1/196/bridge/token/deposit", json(deposit))).status).toBe(200);
    expect(fake.asked[0]?.outputToken).toBe(tokensByChain[196].USDC.address);
    expect((await app.request("/v1/bridge/token/deposit", json(deposit))).status).toBe(200);
    expect(fake.asked[1]?.outputToken).toBe(tokensByChain[143].USDC.address);
  });

  it("refuses bad requests, a deposit from the same chain or an unpinned chain, and a quote that names a stranger", async () => {
    const app = appWith(fakeRelay().relay);
    expect((await app.request("/v1/8453/bridge/token/deposit", json({ ...deposit, amountRaw: "0" }))).status).toBe(400);
    expect((await app.request("/v1/8453/bridge/token/deposit", json({ ...deposit, fromChainId: 8453 }))).status).toBe(400);
    const unpinned = await app.request("/v1/8453/bridge/token/deposit", json({ ...deposit, fromChainId: 56 }));
    expect(unpinned.status).toBe(400);
    expect(JSON.stringify(await unpinned.json())).toMatch(/chain 56/);
    const stranger = fakeRelay((q) => ({ ...q, steps: q.steps.map((s) => (s.id === "deposit" ? { ...s, data: { ...(s.data as object), to: STRANGER } } : s)) }));
    const res = await appWith(stranger.relay).request("/v1/8453/bridge/token/deposit", json(deposit));
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).toMatch(/another contract/);
  });

  it("passes on Relay's refusals with their codes", async () => {
    const fake = fakeRelay();
    const app = appWith(fake.relay);
    fake.setFail(new RelayError("BAD_REQUEST", "Relay refused the transfer: AMOUNT_TOO_LOW"));
    expect((await app.request("/v1/8453/bridge/token/deposit", json(deposit))).status).toBe(400);
    fake.setFail(new RelayError("RATE_LIMITED", "busy"));
    expect((await app.request("/v1/8453/bridge/token/deposit", json(deposit))).status).toBe(429);
  });

  it("reports a deposit: waiting until Relay knows it, then its state and transactions; failure is not final", async () => {
    const fake = fakeRelay();
    const app = appWith(fake.relay, []);
    const read = async () => tokenDepositStatusResponse.parse(await (await app.request(`/v1/bridge/token/status?requestId=${REQUEST_ID.toUpperCase().replace("0X", "0x")}`)).json());
    expect(await read()).toMatchObject({ requestId: REQUEST_ID, state: "waiting", terminal: false });
    fake.setStatus({ status: "failure", failReason: "SOLVER_CAPACITY_EXCEEDED", inTxHashes: [`0x${"12".repeat(32)}`] });
    expect(await read()).toMatchObject({ state: "failure", terminal: false, description: "SOLVER_CAPACITY_EXCEEDED", depositTxHash: `0x${"12".repeat(32)}`, fillTxHash: null });
    fake.setStatus({ status: "failure", refundFailReason: "AMOUNT_TOO_LOW_TO_REFUND" });
    expect((await read()).terminal).toBe(true);
    fake.setStatus({ status: "refund" });
    expect((await read()).terminal).toBe(true);
    fake.setStatus({ status: "success", inTxHashes: [`0x${"12".repeat(32)}`], txHashes: [`0x${"34".repeat(32)}`] });
    expect(await read()).toEqual({ requestId: REQUEST_ID, state: "success", terminal: true, description: null, depositTxHash: `0x${"12".repeat(32)}`, fillTxHash: `0x${"34".repeat(32)}` });
    expect((await app.request("/v1/bridge/token/status?requestId=0xab")).status).toBe(400);
  });

  it("tells the app where token deposits can come from in bridge/chains, and null while they are off", async () => {
    const iris = createIris();
    const on = createApp({ logger: pino({ level: "silent" }), reader: reader(143), otherChains: [reader(8453)], iris, tokenDeposits: { relay: fakeRelay().relay, pin } });
    const chains = bridgeChainsResponse.parse(await (await on.request("/v1/8453/bridge/chains")).json());
    expect(chains.tokenDeposit).toEqual({ fromChainIds: [1, 143, 196, 42161] });
    const off = createApp({ logger: pino({ level: "silent" }), reader: reader(143), iris });
    expect(bridgeChainsResponse.parse(await (await off.request("/v1/bridge/chains")).json()).tokenDeposit).toBeNull();
  });

  it("is off without token deposits", async () => {
    const app = createApp({ logger: pino({ level: "silent" }), reader: reader(143) });
    expect((await app.request("/v1/bridge/token/deposit", json(deposit))).status).toBe(404);
    expect((await app.request(`/v1/bridge/token/status?requestId=${REQUEST_ID}`)).status).toBe(404);
  });
});
