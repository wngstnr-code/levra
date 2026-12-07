import { encodeFunctionData, erc20Abi, maxUint256, type Address, type Hex } from "viem";
import { describe, expect, it } from "vitest";
import { createRelay, planDeposit, QUOTE_TTL_MS, RelayError, relayDepositoryAbi, sharedRelayPin, type RelayPin, type RelayQuote, type RelayQuoteRequest } from "../src";

const USER: Address = "0x1111111111111111111111111111111111111111";
const OTHER: Address = "0x2222222222222222222222222222222222222222";
const MONAD_USDC: Address = "0x754704Bc059F8C67012fEd69BC8A327a5aafb603";
const ARB_USDT: Address = "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9";
const NATIVE: Address = "0x0000000000000000000000000000000000000000";
const DEPOSITORY: Address = "0x4cD00E387622C35bDDB9b4c962C136462338BC31";
const REQUEST_ID: Hex = "0x1796657741f93e782165dc6eff5e9e546e087534b9f813807e609bef95d80d93";
const DEPOSIT_ID: Hex = "0xb9c668127932f715923a8fd2520c2047e284579c31f0c9d1f4a65cbb03cdd9da";
const NOW = Date.parse("2026-12-07T14:00:00Z");

const pin: RelayPin = { depository: DEPOSITORY, originChainIds: new Set([42161, 8453]) };
const req: RelayQuoteRequest = { originChainId: 42161, inputToken: ARB_USDT, amountRaw: 20_000_000n, depositor: USER, destinationChainId: 143, outputToken: MONAD_USDC, recipient: USER };
const eth: RelayQuoteRequest = { ...req, inputToken: NATIVE, amountRaw: 10n ** 16n };

const approveData = (spender: Address, amount: bigint) => encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [spender, amount] });
const erc20Deposit = (depositor: Address = USER, token: Address = ARB_USDT, amount = 20_000_000n) =>
  encodeFunctionData({ abi: relayDepositoryAbi, functionName: "depositErc20", args: [depositor, token, amount, DEPOSIT_ID] });
const nativeDeposit = (depositor: Address = USER) => encodeFunctionData({ abi: relayDepositoryAbi, functionName: "depositNative", args: [depositor, DEPOSIT_ID] });

type Step = RelayQuote["steps"][number];
const tx = (to: Address, data: Hex, value = "0", chainId = 42161) => ({ to, data, value, chainId });
const step = (id: string, data: unknown, over: Partial<Step> = {}): Step => ({ id, kind: "transaction", requestId: REQUEST_ID, data, ...over });

/** A quote in the shape Relay answered on 7 December 2026 (USDT on Arbitrum into USDC on Monad), fields we skip left out. */
const quote = (over: Partial<RelayQuote> = {}, input: RelayQuoteRequest = req): RelayQuote => ({
  requestId: REQUEST_ID,
  steps:
    input.inputToken === NATIVE
      ? [step("deposit", tx(DEPOSITORY, nativeDeposit(), input.amountRaw.toString()))]
      : [step("approve", tx(ARB_USDT, approveData(DEPOSITORY, input.amountRaw))), step("deposit", tx(DEPOSITORY, erc20Deposit()))],
  details: {
    sender: USER.toLowerCase(),
    recipient: USER.toLowerCase(),
    currencyIn: { currency: { chainId: input.originChainId, address: input.inputToken.toLowerCase() }, amount: input.amountRaw.toString() },
    currencyOut: { currency: { chainId: 143, address: MONAD_USDC.toLowerCase() }, amount: "19965443", minimumAmount: "19566134" },
    timeEstimate: 1.4,
  },
  ...over,
});

describe("planDeposit (BE-106)", () => {
  it("turns a token quote into an exact approve and a deposit into the pinned depository", () => {
    expect(planDeposit(req, quote(), pin, NOW)).toEqual({
      requestId: REQUEST_ID,
      expiresAtMs: NOW + QUOTE_TTL_MS,
      estimatedSeconds: 2,
      amountRaw: 20_000_000n,
      expectedReceivedRaw: 19_965_443n,
      minReceivedRaw: 19_566_134n,
      approve: { token: ARB_USDT, spender: DEPOSITORY, amountRaw: 20_000_000n },
      deposit: { to: DEPOSITORY, data: erc20Deposit(), valueRaw: 0n },
    });
  });

  it("sends the native value with a native deposit, and no approval", () => {
    const plan = planDeposit(eth, quote({}, eth), pin, NOW);
    expect(plan.approve).toBeNull();
    expect(plan.deposit).toEqual({ to: DEPOSITORY, data: nativeDeposit(), valueRaw: 10n ** 16n });
    const noValue = quote({ steps: [step("deposit", tx(DEPOSITORY, nativeDeposit(), "0"))] }, eth);
    expect(() => planDeposit(eth, noValue, pin, NOW)).toThrow(/native value/);
  });

  it("still sends its own exact approval when Relay leaves it out over an existing allowance", () => {
    const deposit = quote().steps[1]!;
    expect(planDeposit(req, quote({ steps: [deposit] }), pin, NOW).approve).toEqual({ token: ARB_USDT, spender: DEPOSITORY, amountRaw: 20_000_000n });
  });

  it("reads Relay's older shape too, with the transaction in items", () => {
    const q = quote();
    const items = q.steps.map((s) => ({ ...s, data: undefined, items: [{ data: s.data }] }));
    expect(planDeposit(req, quote({ steps: items, requestId: undefined }), pin, NOW).requestId).toBe(REQUEST_ID);
  });

  it("refuses a quote that changed what was asked", () => {
    const q = quote();
    expect(() => planDeposit({ ...req, recipient: OTHER }, q, pin, NOW)).toThrow(/another recipient/);
    expect(() => planDeposit({ ...req, depositor: OTHER }, q, pin, NOW)).toThrow(/another depositor/);
    expect(() => planDeposit({ ...req, amountRaw: 19_000_000n }, q, pin, NOW)).toThrow(/another input amount/);
    expect(() => planDeposit({ ...req, outputToken: OTHER }, q, pin, NOW)).toThrow(/another output token/);
    expect(() => planDeposit({ ...req, originChainId: 8453 }, q, pin, NOW)).toThrow(/another input token/);
    const out = q.details.currencyOut;
    expect(() => planDeposit(req, quote({ details: { ...q.details, currencyOut: { ...out, minimumAmount: "0" } } }), pin, NOW)).toThrow(/no guaranteed amount/);
    expect(() => planDeposit(req, quote({ details: { ...q.details, currencyOut: { ...out, minimumAmount: undefined } } }), pin, NOW)).toThrow(/no guaranteed amount/);
    expect(() => planDeposit(req, quote({ details: { ...q.details, currencyOut: { ...out, minimumAmount: "19965444" } } }), pin, NOW)).toThrow(/no guaranteed amount/);
  });

  it("refuses an origin chain the depository is not pinned on", () => {
    const bnb = { ...req, originChainId: 56 };
    expect(() => planDeposit(bnb, quote({}, bnb), pin, NOW)).toThrow(/not pinned/);
  });

  it("refuses an approval or a deposit that does not match the request, whatever Relay's details say", () => {
    const [approve, deposit] = quote().steps as [Step, Step];
    const withSteps = (steps: Step[]) => quote({ steps });
    const unlimited = step("approve", tx(ARB_USDT, approveData(DEPOSITORY, maxUint256)));
    expect(() => planDeposit(req, withSteps([unlimited, deposit]), pin, NOW)).toThrow(/another amount/);
    expect(() => planDeposit(req, withSteps([step("approve", tx(ARB_USDT, approveData(OTHER, 20_000_000n))), deposit]), pin, NOW)).toThrow(/another spender/);
    expect(() => planDeposit(req, withSteps([step("approve", tx(OTHER, approveData(DEPOSITORY, 20_000_000n))), deposit]), pin, NOW)).toThrow(/another token/);
    expect(() => planDeposit(req, withSteps([step("approve", tx(ARB_USDT, approveData(DEPOSITORY, 20_000_000n), "1")), deposit]), pin, NOW)).toThrow(/approval with a native value/);
    expect(() => planDeposit(req, withSteps([approve, step("deposit", tx(OTHER, erc20Deposit()))]), pin, NOW)).toThrow(/another contract/);
    expect(() => planDeposit(req, withSteps([approve, step("deposit", tx(DEPOSITORY, erc20Deposit(OTHER)))]), pin, NOW)).toThrow(/another depositor/);
    expect(() => planDeposit(req, withSteps([approve, step("deposit", tx(DEPOSITORY, erc20Deposit(USER, OTHER)))]), pin, NOW)).toThrow(/another token/);
    expect(() => planDeposit(req, withSteps([approve, step("deposit", tx(DEPOSITORY, erc20Deposit(USER, ARB_USDT, 1n)))]), pin, NOW)).toThrow(/another amount/);
    expect(() => planDeposit(req, withSteps([approve, step("deposit", tx(DEPOSITORY, nativeDeposit()))]), pin, NOW)).toThrow(/cannot read/);
    expect(() => planDeposit(req, withSteps([approve, step("deposit", tx(DEPOSITORY, "0xdeadbeef"))]), pin, NOW)).toThrow(/cannot read/);
    expect(() => planDeposit(req, withSteps([approve, step("deposit", tx(DEPOSITORY, erc20Deposit(), "1"))]), pin, NOW)).toThrow(/native value/);
    expect(() => planDeposit(eth, quote({ steps: [step("deposit", tx(DEPOSITORY, nativeDeposit(OTHER), eth.amountRaw.toString()))] }, eth), pin, NOW)).toThrow(/another depositor/);
  });

  it("refuses steps a plain wallet should not run", () => {
    const [approve, deposit] = quote().steps as [Step, Step];
    const withSteps = (steps: Step[]) => quote({ steps });
    expect(() => planDeposit(req, withSteps([{ ...approve, kind: "signature" }, deposit]), pin, NOW)).toThrow(/signature/);
    expect(() => planDeposit(req, withSteps([approve, step("swap", deposit.data), deposit]), pin, NOW)).toThrow(/approve, swap, deposit/);
    expect(() => planDeposit(req, withSteps([deposit, approve]), pin, NOW)).toThrow(/does not run/);
    expect(() => planDeposit(req, withSteps([approve, approve, deposit]), pin, NOW)).toThrow(/does not run/);
    expect(() => planDeposit(eth, quote({ steps: [approve, ...quote({}, eth).steps] }, eth), pin, NOW)).toThrow(/does not run/);
    expect(() => planDeposit(req, withSteps([approve, step("deposit", { ...(deposit.data as object), chainId: 143 })]), pin, NOW)).toThrow(/another chain/);
    expect(() => planDeposit(req, withSteps([approve, step("deposit", { ...(deposit.data as object), data: "0x1234" })]), pin, NOW)).toThrow(/without a target or call/);
    expect(() => planDeposit(req, withSteps([approve, step("deposit", undefined)]), pin, NOW)).toThrow(/without a target or call/);
    expect(() => planDeposit(req, withSteps([approve, { ...deposit, items: [] }]), pin, NOW)).toThrow(/without a transaction/);
    expect(() => planDeposit(req, quote({ requestId: "0x12", steps: [approve, deposit].map((s) => ({ ...s, requestId: undefined })) }), pin, NOW)).toThrow(/no request ID/);
  });
});

describe("sharedRelayPin (BE-106)", () => {
  it("reads the depository and its origin chains from packages/shared, every Levra chain among them", () => {
    const p = sharedRelayPin();
    expect(p.depository).toBe(DEPOSITORY);
    for (const id of [143, 8453, 196, 42161, 1]) expect(p.originChainIds.has(id)).toBe(true);
  });
});

describe("createRelay (BE-106)", () => {
  const answer = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

  it("sends the key and a wallet-only quote request, and reads the quote", async () => {
    let seen: { url: string; init: RequestInit } | undefined;
    const relay = createRelay({
      apiKey: "test-key",
      fetchFn: (async (url: string, init: RequestInit) => {
        seen = { url, init };
        return answer(200, quote())();
      }) as typeof fetch,
    });
    expect((await relay.quote(req)).requestId).toBe(REQUEST_ID);
    expect(seen?.url).toBe("https://api.relay.link/quote/v3");
    expect((seen?.init.headers as Record<string, string>)["x-api-key"]).toBe("test-key");
    expect(JSON.parse(String(seen?.init.body))).toEqual({
      user: USER,
      recipient: USER,
      originChainId: 42161,
      destinationChainId: 143,
      originCurrency: ARB_USDT,
      destinationCurrency: MONAD_USDC,
      amount: "20000000",
      tradeType: "EXACT_INPUT",
      refundTo: USER,
      usePermit: false,
      useDepositAddress: false,
      explicitDeposit: true,
    });
  });

  it("maps Relay's refusals: a refused amount is the caller's, a refused key or an outage is ours", async () => {
    const low = createRelay({ apiKey: "k", fetchFn: answer(400, { message: "Amount is too low", errorCode: "AMOUNT_TOO_LOW" }) as unknown as typeof fetch });
    await expect(low.quote(req)).rejects.toMatchObject({ code: "BAD_REQUEST", message: expect.stringMatching(/AMOUNT_TOO_LOW: Amount is too low/) });
    const key = createRelay({ apiKey: "k", fetchFn: answer(401, { message: "Unauthorized", errorCode: "UNAUTHORIZED_QUOTE" }) as unknown as typeof fetch });
    await expect(key.quote(req)).rejects.toMatchObject({ code: "UPSTREAM_ERROR" });
    const busy = createRelay({ apiKey: "k", fetchFn: answer(429, {}) as unknown as typeof fetch });
    await expect(busy.quote(req)).rejects.toMatchObject({ code: "RATE_LIMITED" });
    const down = createRelay({ apiKey: "k", fetchFn: (async () => Promise.reject(new Error("offline"))) as typeof fetch });
    await expect(down.quote(req)).rejects.toBeInstanceOf(RelayError);
    const odd = createRelay({ apiKey: "k", fetchFn: answer(200, { steps: [] }) as unknown as typeof fetch });
    await expect(odd.quote(req)).rejects.toMatchObject({ code: "UPSTREAM_ERROR" });
  });

  it("reads a status, and null when Relay does not know the request", async () => {
    const done = { status: "success", inTxHashes: [`0x${"12".repeat(32)}`], txHashes: [`0x${"34".repeat(32)}`] };
    let url = "";
    const relay = createRelay({ apiKey: "k", fetchFn: (async (u: string) => ((url = u), answer(200, done)())) as typeof fetch });
    expect((await relay.status(REQUEST_ID))?.status).toBe("success");
    expect(url).toBe(`https://api.relay.link/intents/status/v3?requestId=${REQUEST_ID}`);
    expect(await createRelay({ apiKey: "k", fetchFn: answer(404, {}) as unknown as typeof fetch }).status(REQUEST_ID)).toBeNull();
  });
});
