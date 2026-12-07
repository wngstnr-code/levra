import { planDeposit, RelayError, type RelayPin, type RelaySource } from "@levra/relay";
import { tokensByChain } from "@levra/shared/addresses";
import { tokenDepositRequest, tokenDepositStatusQuery, type TokenDepositPlan, type TokenDepositStatusResponse } from "@levra/shared/api";
import { Hono } from "hono";
import { encodeFunctionData, erc20Abi, getAddress, isHex } from "viem";
import { ApiHttpError } from "../errors";
import type { Compliance } from "./compliance";

/** Token deposits through Relay (BE-106, D-124): the client, and the depository pinned in `packages/shared`. */
export type TokenDeposits = { relay: RelaySource; pin: RelayPin };

function fromRelay(err: unknown): never {
  if (err instanceof RelayError) throw new ApiHttpError(err.code, err.message, undefined, err);
  throw err;
}

/** The chains a token deposit into `chainId` can come from: every pinned chain but itself, in order. */
export const tokenDepositSources = (pin: RelayPin, chainId: number) => [...pin.originChainIds].filter((id) => id !== chainId).sort((a, b) => a - b);

/**
 * `POST /v1/:chainId/bridge/token/deposit`: a token from another chain into USDC on this one through Relay. The user's
 * wallet approves and sends the deposit; Relay fills on this chain or refunds on the origin chain. The API holds no funds
 * and no keys, and checks every quote against the request and the pinned depository before the wallet sees it.
 */
export function tokenDepositRoutes(chainId: number, { relay, pin }: TokenDeposits, compliance?: Compliance, now: () => number = Date.now) {
  const app = new Hono();
  const usdc = tokensByChain[chainId as keyof typeof tokensByChain]?.USDC.address;
  if (!usdc) return app;

  app.post("/v1/bridge/token/deposit", async (c) => {
    const parsed = tokenDepositRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) throw new ApiHttpError("BAD_REQUEST", "Invalid token deposit request.", parsed.error.issues);
    const body = parsed.data;
    const recipient = getAddress(body.recipient);
    if (compliance) await compliance.require(c, recipient, chainId);
    if (body.fromChainId === chainId) throw new ApiHttpError("BAD_REQUEST", "The token is already on this chain: swap it here instead.");
    if (!pin.originChainIds.has(body.fromChainId)) throw new ApiHttpError("BAD_REQUEST", `Tokens cannot come from chain ${body.fromChainId} yet.`);

    const req = {
      originChainId: body.fromChainId,
      inputToken: getAddress(body.inputToken),
      amountRaw: BigInt(body.amountRaw),
      depositor: getAddress(body.depositor),
      destinationChainId: chainId,
      outputToken: usdc,
      recipient,
    };
    try {
      const plan = planDeposit(req, await relay.quote(req), pin, now());
      const approve = plan.approve;
      return c.json({
        requestId: plan.requestId,
        fromChainId: req.originChainId,
        toChainId: chainId,
        inputToken: req.inputToken,
        amountRaw: plan.amountRaw.toString(),
        expectedReceivedRaw: plan.expectedReceivedRaw.toString(),
        minReceivedRaw: plan.minReceivedRaw.toString(),
        expiresAt: plan.expiresAtMs,
        estimatedSeconds: plan.estimatedSeconds,
        approveReset: approve && { to: approve.token, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [approve.spender, 0n] }) },
        approve: approve && {
          to: approve.token,
          data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [approve.spender, approve.amountRaw] }),
          token: approve.token,
          spender: approve.spender,
        },
        deposit: { to: plan.deposit.to, data: plan.deposit.data, valueRaw: plan.deposit.valueRaw.toString() },
      } satisfies TokenDepositPlan);
    } catch (err) {
      return fromRelay(err);
    }
  });

  return app;
}

const txHash = (ref: string | undefined) => (ref && isHex(ref) && ref.length === 66 ? (ref.toLowerCase() as `0x${string}`) : null);

/** Relay's final states. `failure` is not one of them: Relay retries or refunds, unless the refund failed too (05). */
const isTerminal = (status: string, refundFailed: boolean) => status === "success" || status === "refund" || (status === "failure" && refundFailed);

/** `GET /v1/bridge/token/status`: where one Relay deposit is, whatever its chains. */
export function tokenDepositStatusRoutes(relay: RelaySource) {
  const app = new Hono();
  app.get("/v1/bridge/token/status", async (c) => {
    const parsed = tokenDepositStatusQuery.safeParse(c.req.query());
    if (!parsed.success) throw new ApiHttpError("BAD_REQUEST", "Give the requestId of the token deposit.", parsed.error.issues);
    const requestId = parsed.data.requestId.toLowerCase();
    const s = await relay.status(requestId).catch(fromRelay);
    if (!s) return c.json({ requestId, state: "waiting", terminal: false, description: null, depositTxHash: null, fillTxHash: null } satisfies TokenDepositStatusResponse);
    return c.json({
      requestId,
      state: s.status,
      terminal: isTerminal(s.status, Boolean(s.refundFailReason)),
      description: s.failReason ?? s.refundFailReason ?? null,
      depositTxHash: txHash(s.inTxHashes?.[0]),
      fillTxHash: txHash(s.txHashes?.[0]),
    } satisfies TokenDepositStatusResponse);
  });
  return app;
}
