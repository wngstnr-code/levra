import { z } from "zod";
import { address, hex, rawAmount, usdRaw } from "./primitives";

/**
 * USDC in and out of a Levra chain through Circle CCTP V2 (BE-85, D-54), at `/v1/:chainId/bridge/...`. The user's
 * wallet signs every step on the source chain; Circle's Forwarding Service mints on the destination, so the user needs
 * no gas there. The API holds no funds and no keys.
 */
export const bridgeChain = z.object({
  chainId: z.number().int().positive(),
  name: z.string(),
  /** Circle's domain ID. */
  domain: z.number().int().nonnegative(),
  /** Native USDC on that chain, 6 decimals. */
  usdc: address,
  /** A transfer from this chain uses Fast Transfer. Where it does not, Circle's standard transfer is already fast. */
  fast: z.boolean(),
});
export type BridgeChain = z.infer<typeof bridgeChain>;

/**
 * `GET /v1/:chainId/bridge/chains`: the chains USDC can come from and go to. `tokenDeposit` lists the chains other tokens
 * can come from through `bridge/token/deposit`, or is null while those deposits are off on this API (BE-106).
 */
export const bridgeChainsResponse = z.object({
  chains: z.array(bridgeChain),
  tokenDeposit: z.object({ fromChainIds: z.array(z.number().int().positive()) }).nullable().optional(),
});
export type BridgeChainsResponse = z.infer<typeof bridgeChainsResponse>;

/** `POST /v1/:chainId/bridge/deposit`: USDC from `fromChainId` into `recipient` on this chain. Region and terms apply. */
export const bridgeDepositRequest = z.object({
  fromChainId: z.number().int().positive(),
  amountRaw: usdRaw,
  recipient: address,
});
export type BridgeDepositRequest = z.infer<typeof bridgeDepositRequest>;

/** `POST /v1/:chainId/bridge/withdraw`: USDC from `user` on this chain to `recipient` on `toChainId`. Never gated. */
export const bridgeWithdrawRequest = z.object({
  toChainId: z.number().int().positive(),
  amountRaw: usdRaw,
  user: address,
  recipient: address,
});
export type BridgeWithdrawRequest = z.infer<typeof bridgeWithdrawRequest>;

export const call = z.object({ to: address, data: hex });
export type Call = z.infer<typeof call>;

/** What the wallet sends on `fromChainId`: `approve` (skip it if the allowance already covers `amountRaw`), then `burn`. */
export const bridgePlan = z.object({
  fromChainId: z.number().int().positive(),
  toChainId: z.number().int().positive(),
  amountRaw: usdRaw,
  /** The most Circle can take: its percentage fee (Fast Transfer) plus the forwarding fee. Taken from the amount. */
  maxFeeRaw: usdRaw,
  /** `amountRaw - maxFeeRaw`; usually a little more arrives. */
  minReceivedRaw: usdRaw,
  finality: z.enum(["fast", "standard"]),
  estimatedSeconds: z.number().int().nonnegative(),
  approve: call.extend({ token: address, spender: address }),
  burn: call,
});
export type BridgePlan = z.infer<typeof bridgePlan>;

/**
 * `GET /v1/bridge/status?fromChainId=&txHash=` for the burn transaction. NOT_FOUND until Circle has seen the burn
 * (keep polling), ATTESTING, MINTING (the Forwarding Service is minting), COMPLETE, or FAILED: forwarding failed and
 * `manualMint` is a call anyone can send on the destination chain; the USDC still goes to the recipient.
 */
export const bridgeStatusQuery = z.object({
  fromChainId: z
    .string()
    .regex(/^[1-9][0-9]{0,9}$/)
    .transform(Number),
  txHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/),
});
export type BridgeStatusQuery = z.infer<typeof bridgeStatusQuery>;

export const bridgeState = z.enum(["NOT_FOUND", "ATTESTING", "MINTING", "COMPLETE", "FAILED"]);
export type BridgeState = z.infer<typeof bridgeState>;

const requestId = z.string().regex(/^0x[0-9a-f]{64}$/);

/**
 * `POST /v1/:chainId/bridge/token/deposit` (BE-106, D-124): a token from `fromChainId` (one of `tokenDeposit.fromChainIds`
 * in `bridge/chains`), bridged and swapped into USDC for `recipient` on this chain, through Relay. `depositor` is the
 * wallet that signs on `fromChainId`. `inputToken` is the zero address for the native token. `amountRaw` is in the input
 * token's own decimals. Region and terms apply to `recipient`.
 */
export const tokenDepositRequest = z.object({
  fromChainId: z.number().int().positive(),
  inputToken: address,
  amountRaw: rawAmount.refine((v) => v !== "0", "amountRaw must be above zero"),
  depositor: address,
  recipient: address,
});
export type TokenDepositRequest = z.infer<typeof tokenDepositRequest>;

/**
 * What the wallet sends on `fromChainId`, in order: `approveReset` only when the wallet's allowance for `approve.spender`
 * is above zero now (tokens like USDT refuse a change between two non-zero allowances), `approve` when given, then
 * `deposit` with `valueRaw` of native token. If the deposit is not filled, Relay refunds `depositor` on `fromChainId`.
 */
export const tokenDepositPlan = z.object({
  /** Poll `GET /v1/bridge/token/status?requestId=` with it after the deposit. */
  requestId,
  fromChainId: z.number().int().positive(),
  toChainId: z.number().int().positive(),
  inputToken: address,
  amountRaw: rawAmount,
  /** USDC on this chain: what Relay expects to deliver, and the least it guarantees. Relay's fees are already taken. */
  expectedReceivedRaw: usdRaw,
  minReceivedRaw: usdRaw,
  /** Unix ms: ask again after this, prices move (initial proposal: 30 seconds after it was served). */
  expiresAt: z.number().int().nonnegative(),
  estimatedSeconds: z.number().int().nonnegative().nullable(),
  /** Null for the native token. */
  approveReset: call.nullable(),
  /** Null only for the native token. Send it even when an allowance exists: it sets the allowance to exactly `amountRaw`. */
  approve: call.extend({ token: address, spender: address }).nullable(),
  deposit: call.extend({ valueRaw: rawAmount }),
});
export type TokenDepositPlan = z.infer<typeof tokenDepositPlan>;

export const tokenDepositStatusQuery = z.object({ requestId: z.string().regex(/^0x[0-9a-fA-F]{64}$/) });
export type TokenDepositStatusQuery = z.infer<typeof tokenDepositStatusQuery>;

/**
 * `GET /v1/bridge/token/status?requestId=`. `state` is Relay's own value: `waiting` until it sees the deposit, then
 * `depositing`, `pending`, `submitted`, and `success`, or `refund` (the deposit went back to the depositor on its own
 * chain). `failure` is not final: Relay retries or refunds. Stop when `terminal` is true; `description` can be shown.
 */
export const tokenDepositStatusResponse = z.object({
  requestId,
  state: z.string(),
  terminal: z.boolean(),
  description: z.string().nullable(),
  depositTxHash: hex.nullable(),
  fillTxHash: hex.nullable(),
});
export type TokenDepositStatusResponse = z.infer<typeof tokenDepositStatusResponse>;

export const bridgeStatusResponse = z.object({
  state: bridgeState,
  fromChainId: z.number().int().positive(),
  toChainId: z.number().int().positive().nullable(),
  txHash: hex,
  amountRaw: usdRaw.nullable(),
  feeRaw: usdRaw.nullable(),
  receivedRaw: usdRaw.nullable(),
  mintTxHash: hex.nullable(),
  /** Circle's reason for holding the attestation, for example `insufficient_fee`. */
  delayReason: z.string().nullable(),
  manualMint: call.nullable(),
});
export type BridgeStatusResponse = z.infer<typeof bridgeStatusResponse>;
