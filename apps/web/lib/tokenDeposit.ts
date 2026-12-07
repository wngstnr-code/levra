import { tokenDepositPlan, tokenDepositStatusResponse, type Call, type TokenDepositPlan, type TokenDepositRequest, type TokenDepositStatusResponse } from "@levra/shared/api";
import { relayDepository } from "@levra/shared/addresses";
import { relayDepositoryAbi } from "@levra/relay";
import { decodeFunctionData, erc20Abi, zeroAddress, type Address, type Hex } from "viem";
import type { Config } from "wagmi";
import { readContract, sendTransaction, switchChain, waitForTransactionReceipt } from "wagmi/actions";
import { apiPath } from "./api/client";

/**
 * Deposits of other tokens through Relay (FE-103, D-124, 03 "Deposits of other tokens through Relay"): the API plans an
 * approve and a deposit into Relay's depository on the token's own chain, and Relay delivers USDC here.
 */

export type TokenStep = "quoting" | "switching" | "resetting" | "approving" | "depositing" | "sent";

export const NATIVE = zeroAddress;

export function planTokenDeposit(chainId: number, body: TokenDepositRequest, signal?: AbortSignal): Promise<TokenDepositPlan> {
  return apiPath("POST", "/v1/bridge/token/deposit", tokenDepositPlan, { chainId, body, signal });
}

export function tokenDepositStatus(requestId: string, signal?: AbortSignal): Promise<TokenDepositStatusResponse> {
  return apiPath("GET", "/v1/bridge/token/status", tokenDepositStatusResponse, { query: { requestId }, signal });
}

export class UnsafeTokenPlanError extends Error {}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * Checks a plan against what the user asked for before the wallet signs anything. The API already checks Relay's
 * answer; this is the second lock in the browser: the chains and amount, approvals only to the pinned depository and
 * only for this token, and a deposit into the depository whose own call data names this wallet, token and amount.
 */
export function checkTokenPlan(plan: TokenDepositPlan, want: { fromChainId: number; toChainId: number; inputToken: Address; amountRaw: bigint; depositor: Address }): void {
  const fail = (why: string): never => {
    throw new UnsafeTokenPlanError(why);
  };
  const depository = relayDepository.address;
  if (!(relayDepository.originChainIds as readonly number[]).includes(want.fromChainId)) fail("origin chain");
  if (plan.fromChainId !== want.fromChainId || plan.toChainId !== want.toChainId) fail("chain");
  if (!same(plan.inputToken, want.inputToken) || BigInt(plan.amountRaw) !== want.amountRaw) fail("amount");
  const native = same(want.inputToken, NATIVE);

  const checkApprove = (c: Call, amount: bigint) => {
    if (!same(c.to, want.inputToken)) fail("approve target");
    const d = decodeFunctionData({ abi: erc20Abi, data: c.data });
    if (d.functionName !== "approve" || !same(d.args[0], depository) || d.args[1] !== amount) fail("approve call");
  };
  if (native) {
    if (plan.approve || plan.approveReset) fail("approve on native");
  } else {
    if (!plan.approve) fail("approve missing");
    if (!same(plan.approve!.spender, depository) || !same(plan.approve!.token, want.inputToken)) fail("approve spender");
    checkApprove(plan.approve!, want.amountRaw);
    if (plan.approveReset) checkApprove(plan.approveReset, 0n);
  }

  if (!same(plan.deposit.to, depository)) fail("deposit target");
  const d = decodeFunctionData({ abi: relayDepositoryAbi, data: plan.deposit.data });
  if (native) {
    if (d.functionName !== "depositNative" || !same(d.args[0], want.depositor) || BigInt(plan.deposit.valueRaw) !== want.amountRaw) fail("deposit call");
  } else {
    if (d.functionName !== "depositErc20") fail("deposit call");
    const [depositor, token, amount] = d.args as readonly [Address, Address, bigint, Hex];
    if (!same(depositor, want.depositor) || !same(token, want.inputToken) || amount !== want.amountRaw || BigInt(plan.deposit.valueRaw) !== 0n) fail("deposit call");
  }
}

async function send(config: Config, chainId: number, account: Address, call: Call, value = 0n): Promise<Hex> {
  const hash = await sendTransaction(config, { account, to: call.to, data: call.data, value, chainId });
  const receipt = await waitForTransactionReceipt(config, { hash, chainId });
  if (receipt.status !== "success") throw new Error("reverted");
  return hash;
}

/**
 * Switches the wallet to the token's chain, then sends what the plan asks, in order. The reset is sent only when the
 * wallet's allowance is still above zero right now (it can change after the plan was made). Returns the deposit hash.
 */
export async function runTokenPlan(config: Config, account: Address, plan: TokenDepositPlan, onStep: (s: TokenStep) => void): Promise<Hex> {
  onStep("switching");
  await switchChain(config, { chainId: plan.fromChainId });
  if (plan.approve) {
    if (plan.approveReset) {
      const allowance = await readContract(config, { address: plan.approve.token, abi: erc20Abi, functionName: "allowance", args: [account, plan.approve.spender], chainId: plan.fromChainId });
      if (allowance > 0n) {
        onStep("resetting");
        await send(config, plan.fromChainId, account, plan.approveReset);
      }
    }
    onStep("approving");
    await send(config, plan.fromChainId, account, plan.approve);
  }
  onStep("depositing");
  const hash = await send(config, plan.fromChainId, account, plan.deposit, BigInt(plan.deposit.valueRaw));
  onStep("sent");
  return hash;
}

/** A plan is fresh until `expiresAt` (unix ms); after that the app asks again before the wallet starts. */
export function planExpired(plan: TokenDepositPlan, nowMs = Date.now()): boolean {
  return nowMs >= plan.expiresAt;
}

export const unixNow = () => Math.floor(Date.now() / 1000);

/** Relay's own states, grouped for the screen. `failure` is not final unless the API says `terminal`. */
export function tokenOutcome(s: TokenDepositStatusResponse | undefined): "waiting" | "moving" | "done" | "refunded" | "failed" {
  if (!s) return "waiting";
  if (s.state === "success") return "done";
  if (s.state === "refund") return "refunded";
  if (s.terminal) return "failed";
  return s.state === "waiting" ? "waiting" : "moving";
}

const SAVED_KEY = "levra.tokenDeposit";

/** The last deposit per wallet, so a reload or a closed tab can still follow it. */
export type SavedTokenDeposit = { requestId: Hex; fromChainId: number; toChainId: number; depositHash: Hex; label: string; at: number };

export function loadTokenDeposit(user: Address): SavedTokenDeposit | null {
  try {
    const raw = localStorage.getItem(`${SAVED_KEY}.${user.toLowerCase()}`);
    return raw ? (JSON.parse(raw) as SavedTokenDeposit) : null;
  } catch {
    return null;
  }
}

export function saveTokenDeposit(user: Address, d: SavedTokenDeposit | null): void {
  try {
    const key = `${SAVED_KEY}.${user.toLowerCase()}`;
    if (d) localStorage.setItem(key, JSON.stringify(d));
    else localStorage.removeItem(key);
  } catch {
    // Storage can be off; the deposit still completes, only the resume is lost.
  }
}
