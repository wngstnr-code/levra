import type { TokenDepositPlan } from "@levra/shared/api";
import { relayDepository } from "@levra/shared/addresses";
import { relayDepositoryAbi } from "@levra/relay";
import { encodeFunctionData, erc20Abi, type Address, type Hex } from "viem";
import { describe, expect, it } from "vitest";
import { checkTokenPlan, NATIVE, tokenOutcome, UnsafeTokenPlanError } from "./tokenDeposit";

const DEP = relayDepository.address;
const USER = "0x1111111111111111111111111111111111111111" as Address;
const OTHER = "0x2222222222222222222222222222222222222222" as Address;
const USDT = "0x3333333333333333333333333333333333333333" as Address;
const ID = `0x${"ab".repeat(32)}` as Hex;
const AMOUNT = 5_000_000n;

const approve = (spender: Address, amount: bigint, token = USDT) => ({ to: token, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [spender, amount] }) });

function tokenPlan(over: Partial<TokenDepositPlan> = {}): TokenDepositPlan {
  return {
    requestId: ID,
    fromChainId: 42161,
    toChainId: 8453,
    inputToken: USDT,
    amountRaw: AMOUNT.toString(),
    expectedReceivedRaw: "4990000",
    minReceivedRaw: "4900000",
    expiresAt: 0,
    estimatedSeconds: 5,
    approveReset: null,
    approve: { ...approve(DEP, AMOUNT), token: USDT, spender: DEP },
    deposit: { to: DEP, data: encodeFunctionData({ abi: relayDepositoryAbi, functionName: "depositErc20", args: [USER, USDT, AMOUNT, ID] }), valueRaw: "0" },
    ...over,
  };
}

function nativePlan(over: Partial<TokenDepositPlan> = {}): TokenDepositPlan {
  return tokenPlan({
    inputToken: NATIVE,
    approve: null,
    deposit: { to: DEP, data: encodeFunctionData({ abi: relayDepositoryAbi, functionName: "depositNative", args: [USER, ID] }), valueRaw: AMOUNT.toString() },
    ...over,
  });
}

const wantToken = { fromChainId: 42161, toChainId: 8453, inputToken: USDT, amountRaw: AMOUNT, depositor: USER };
const wantNative = { ...wantToken, inputToken: NATIVE };
const unsafe = (fn: () => void) => expect(fn).toThrow(UnsafeTokenPlanError);

describe("checkTokenPlan", () => {
  it("passes a token plan and a native plan that match the request", () => {
    expect(() => checkTokenPlan(tokenPlan(), wantToken)).not.toThrow();
    expect(() => checkTokenPlan(tokenPlan({ approveReset: approve(DEP, 0n) }), wantToken)).not.toThrow();
    expect(() => checkTokenPlan(nativePlan(), wantNative)).not.toThrow();
  });

  it("refuses an approval to anyone but the pinned depository, or for another amount", () => {
    unsafe(() => checkTokenPlan(tokenPlan({ approve: { ...approve(OTHER, AMOUNT), token: USDT, spender: OTHER } }), wantToken));
    unsafe(() => checkTokenPlan(tokenPlan({ approve: { ...approve(OTHER, AMOUNT), token: USDT, spender: DEP } }), wantToken));
    unsafe(() => checkTokenPlan(tokenPlan({ approve: { ...approve(DEP, 2n ** 256n - 1n), token: USDT, spender: DEP } }), wantToken));
    unsafe(() => checkTokenPlan(tokenPlan({ approveReset: approve(OTHER, 0n) }), wantToken));
  });

  it("refuses a deposit to another contract, for another wallet, token or amount", () => {
    const good = tokenPlan().deposit;
    unsafe(() => checkTokenPlan(tokenPlan({ deposit: { ...good, to: OTHER } }), wantToken));
    const dep = (args: readonly [Address, Address, bigint, Hex]) => ({ to: DEP, data: encodeFunctionData({ abi: relayDepositoryAbi, functionName: "depositErc20", args }), valueRaw: "0" });
    unsafe(() => checkTokenPlan(tokenPlan({ deposit: dep([OTHER, USDT, AMOUNT, ID]) }), wantToken));
    unsafe(() => checkTokenPlan(tokenPlan({ deposit: dep([USER, OTHER, AMOUNT, ID]) }), wantToken));
    unsafe(() => checkTokenPlan(tokenPlan({ deposit: dep([USER, USDT, AMOUNT - 1n, ID]) }), wantToken));
    unsafe(() => checkTokenPlan(tokenPlan({ deposit: { ...good, valueRaw: "1" } }), wantToken));
  });

  it("refuses a native deposit with another value or wallet, and approvals on a native plan", () => {
    unsafe(() => checkTokenPlan(nativePlan({ deposit: { ...nativePlan().deposit, valueRaw: "1" } }), wantNative));
    const other = { to: DEP, data: encodeFunctionData({ abi: relayDepositoryAbi, functionName: "depositNative", args: [OTHER, ID] }), valueRaw: AMOUNT.toString() };
    unsafe(() => checkTokenPlan(nativePlan({ deposit: other }), wantNative));
    unsafe(() => checkTokenPlan(nativePlan({ approve: { ...approve(DEP, AMOUNT), token: USDT, spender: DEP } }), wantNative));
  });

  it("refuses other chains or amounts than asked, and origins outside the pin", () => {
    unsafe(() => checkTokenPlan(tokenPlan({ toChainId: 143 }), wantToken));
    unsafe(() => checkTokenPlan(tokenPlan({ amountRaw: "1" }), wantToken));
    unsafe(() => checkTokenPlan(tokenPlan({ fromChainId: 999 }), { ...wantToken, fromChainId: 999 }));
  });
});

describe("tokenOutcome", () => {
  const s = (state: string, terminal = false) => ({ requestId: ID, state, terminal, description: null, depositTxHash: null, fillTxHash: null });
  it("groups Relay's states", () => {
    expect(tokenOutcome(undefined)).toBe("waiting");
    expect(tokenOutcome(s("waiting"))).toBe("waiting");
    expect(tokenOutcome(s("pending"))).toBe("moving");
    expect(tokenOutcome(s("failure"))).toBe("moving");
    expect(tokenOutcome(s("failure", true))).toBe("failed");
    expect(tokenOutcome(s("success", true))).toBe("done");
    expect(tokenOutcome(s("refund", true))).toBe("refunded");
  });
});
