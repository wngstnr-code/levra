import { decodeFunctionData, erc20Abi, getAddress, isAddress, parseAbi, type Address, type Hex } from "viem";
import { RelayError, relayTx, type RelayQuote, type RelayQuoteRequest, type RelayTx } from "./client";
import type { RelayPin } from "./pin";

/** Relay's RelayDepository v2, the two calls a plain deposit makes (selectors checked against live quotes, 05). */
export const relayDepositoryAbi = parseAbi([
  "function depositNative(address depositor, bytes32 id) payable",
  "function depositErc20(address depositor, address token, uint256 amount, bytes32 id)",
]);

/** How long a served plan counts as fresh before the app asks again (initial proposal, like the CCTP fees). */
export const QUOTE_TTL_MS = 30_000;

export type DepositPlan = {
  requestId: Hex;
  expiresAtMs: number;
  estimatedSeconds: number | null;
  amountRaw: bigint;
  expectedReceivedRaw: bigint;
  minReceivedRaw: bigint;
  /** Null only for the native token. Always sent for a token: it sets the allowance to exactly `amountRaw`. */
  approve: { token: Address; spender: Address; amountRaw: bigint } | null;
  /** The deposit itself, sent on the origin chain to the pinned depository. */
  deposit: { to: Address; data: Hex; valueRaw: bigint };
};

/** The native token as Relay names it: the zero address, or the 0xEeee placeholder some tools use. */
export const isNative = (token: string) => /^0x0{40}$/i.test(token) || /^0xe{40}$/i.test(token);

const same = (a: string, b: string) =>
  (isNative(a) && isNative(b)) || (isAddress(a, { strict: false }) && isAddress(b, { strict: false }) && getAddress(a) === getAddress(b));

const isCallData = (data: string): data is Hex => /^0x([0-9a-fA-F]{2}){4,}$/.test(data);

function bad(why: string): never {
  throw new RelayError("UPSTREAM_ERROR", `Relay sent a quote this API will not pass on: ${why}.`);
}

/** Every transaction of every step, in order. A step to sign rather than send stops the quote. */
function transactions(q: RelayQuote): { stepId: string; tx: RelayTx }[] {
  return q.steps.flatMap((s) => {
    if (s.kind !== "transaction") bad(`a step this wallet flow does not run (${s.id}, ${s.kind})`);
    const raw = s.items ? s.items.map((i) => i.data) : [s.data];
    if (raw.length === 0) bad(`a step without a transaction (${s.id})`);
    return raw.map((d) => {
      const tx = relayTx.safeParse(d);
      if (!tx.success || !isAddress(tx.data.to, { strict: false }) || !isCallData(tx.data.data)) bad(`a transaction without a target or call (${s.id})`);
      return { stepId: s.id, tx: tx.data };
    });
  });
}

function decode<T>(read: () => T, why: string): T {
  try {
    return read();
  } catch {
    return bad(why);
  }
}

/**
 * Checks a Relay quote against what was asked and the pinned depository, and turns it into calls for the user's wallet.
 * The wallet signs them, so nothing Relay did not promise for this request may reach it: the tokens, amount, sender and
 * recipient must echo the request; the only calls allowed are an exact `approve` of the input token to the depository
 * and a deposit into the depository whose own arguments name this depositor, token and amount (decoded here, not taken
 * from Relay's words). A swap, a permit, a signature, another target or another chain stops it (D-124, T-25).
 */
export function planDeposit(req: RelayQuoteRequest, q: RelayQuote, pin: RelayPin, nowMs: number): DepositPlan {
  if (!pin.originChainIds.has(req.originChainId)) bad("a chain the depository is not pinned on");
  const native = isNative(req.inputToken);
  const d = q.details;
  if (d.currencyIn.currency.chainId !== req.originChainId || !same(d.currencyIn.currency.address, req.inputToken)) bad("another input token");
  if (BigInt(d.currencyIn.amount) !== req.amountRaw) bad("another input amount");
  if (!same(d.sender, req.depositor)) bad("another depositor");
  if (d.currencyOut.currency.chainId !== req.destinationChainId || !same(d.currencyOut.currency.address, req.outputToken)) bad("another output token");
  if (!same(d.recipient, req.recipient)) bad("another recipient");

  const expected = BigInt(d.currencyOut.amount);
  const min = d.currencyOut.minimumAmount === undefined ? 0n : BigInt(d.currencyOut.minimumAmount);
  if (min === 0n || min > expected) bad("no guaranteed amount");

  const requestId = q.requestId ?? q.steps.find((s) => s.requestId)?.requestId;
  if (!requestId || !/^0x[0-9a-fA-F]{64}$/.test(requestId)) bad("no request ID");

  const txs = transactions(q);
  for (const { tx } of txs) if (tx.chainId !== req.originChainId) bad("a step on another chain");
  const ids = txs.map((t) => t.stepId).join(", ");
  // Relay may leave the approval out when the wallet's allowance already covers the amount; ours is always sent.
  const shapes = native ? ["deposit"] : ["approve, deposit", "deposit"];
  if (!shapes.includes(ids)) bad(`steps this wallet flow does not run (${ids})`);

  let approve: DepositPlan["approve"] = null;
  if (!native) approve = { token: getAddress(req.inputToken), spender: pin.depository, amountRaw: req.amountRaw };
  if (!native && txs.length === 2) {
    const a = txs[0]!.tx;
    if (!same(a.to, req.inputToken)) bad("an approval of another token");
    if (BigInt(a.value) !== 0n) bad("an approval with a native value");
    const call = decode(() => decodeFunctionData({ abi: erc20Abi, data: a.data as Hex }), "an approval this API cannot read");
    if (call.functionName !== "approve") bad("an approval this API cannot read");
    const [spender, value] = call.args;
    if (getAddress(spender) !== pin.depository) bad("an approval of another spender");
    if (value !== req.amountRaw) bad("an approval of another amount");
  }

  const dep = txs.at(-1)!.tx;
  if (getAddress(dep.to) !== pin.depository) bad("a deposit into another contract");
  const value = BigInt(dep.value);
  if (value !== (native ? req.amountRaw : 0n)) bad("a deposit with an unexpected native value");
  const call = decode(() => decodeFunctionData({ abi: relayDepositoryAbi, data: dep.data as Hex }), "a deposit this API cannot read");
  if (native) {
    if (call.functionName !== "depositNative") bad("a deposit this API cannot read");
    if (getAddress(call.args[0]) !== getAddress(req.depositor)) bad("a deposit for another depositor");
  } else {
    if (call.functionName !== "depositErc20") bad("a deposit this API cannot read");
    const [depositor, token, amountRaw] = call.args;
    if (getAddress(depositor) !== getAddress(req.depositor)) bad("a deposit for another depositor");
    if (getAddress(token) !== getAddress(req.inputToken)) bad("a deposit of another token");
    if (amountRaw !== req.amountRaw) bad("a deposit of another amount");
  }

  return {
    requestId: requestId.toLowerCase() as Hex,
    expiresAtMs: nowMs + QUOTE_TTL_MS,
    estimatedSeconds: d.timeEstimate == null ? null : Math.ceil(d.timeEstimate),
    amountRaw: req.amountRaw,
    expectedReceivedRaw: expected,
    minReceivedRaw: min,
    approve,
    deposit: { to: pin.depository, data: dep.data as Hex, valueRaw: value },
  };
}
