import { z } from "zod";

/** Relay API (BE-106, D-124). `/quote/v3` needs the key on every call; the status read does not (05). */
export const RELAY_URL = "https://api.relay.link";

export type RelayErrorCode = "BAD_REQUEST" | "RATE_LIMITED" | "UPSTREAM_ERROR";

export class RelayError extends Error {
  constructor(
    readonly code: RelayErrorCode,
    message: string,
    cause?: unknown,
  ) {
    super(message, { cause });
  }
}

const amount = z.string().regex(/^[0-9]+$/);
const currencyAmount = z
  .object({
    currency: z.object({ chainId: z.number().int(), address: z.string() }).passthrough(),
    amount,
    minimumAmount: amount.optional(),
  })
  .passthrough();

/** One transaction of a step. Relay's v3 docs put it on the step, its older shape in `items[]`: both are read. */
export const relayTx = z.object({ to: z.string(), data: z.string(), value: amount.default("0"), chainId: z.number().int() }).passthrough();
export type RelayTx = z.infer<typeof relayTx>;

const step = z
  .object({
    id: z.string(),
    kind: z.string(),
    requestId: z.string().optional(),
    data: z.unknown().optional(),
    items: z.array(z.object({ data: z.unknown() }).passthrough()).optional(),
  })
  .passthrough();

export const relayQuote = z
  .object({
    requestId: z.string().optional(),
    /** Read one by one in `planDeposit`, where any step but an approve and a deposit stops the quote. */
    steps: z.array(step).min(1),
    details: z
      .object({
        sender: z.string(),
        recipient: z.string(),
        currencyIn: currencyAmount,
        currencyOut: currencyAmount,
        timeEstimate: z.number().nonnegative().nullish(),
      })
      .passthrough(),
  })
  .passthrough();
export type RelayQuote = z.infer<typeof relayQuote>;

export const relayStatus = z
  .object({
    status: z.string(),
    inTxHashes: z.array(z.string()).nullish(),
    txHashes: z.array(z.string()).nullish(),
    failReason: z.string().nullish(),
    refundFailReason: z.string().nullish(),
  })
  .passthrough();
export type RelayStatus = z.infer<typeof relayStatus>;

export type RelayQuoteRequest = {
  originChainId: number;
  inputToken: string;
  amountRaw: bigint;
  depositor: string;
  destinationChainId: number;
  outputToken: string;
  recipient: string;
};

export type RelaySource = {
  quote(req: RelayQuoteRequest): Promise<RelayQuote>;
  /** Null when Relay does not know the request. */
  status(requestId: string): Promise<RelayStatus | null>;
};

function errorText(body: unknown): string {
  const b = body as { message?: unknown; errorCode?: unknown } | null;
  return [b?.errorCode, b?.message].filter((x) => typeof x === "string" && x.length > 0).join(": ");
}

export function createRelay({ apiKey, baseUrl = RELAY_URL, fetchFn = fetch, timeoutMs = 15_000 }: { apiKey: string; baseUrl?: string; fetchFn?: typeof fetch; timeoutMs?: number }): RelaySource {
  async function call(path: string, init: RequestInit = {}): Promise<{ status: number; body: unknown }> {
    let res: Response;
    try {
      res = await fetchFn(`${baseUrl}${path}`, {
        ...init,
        signal: AbortSignal.timeout(timeoutMs),
        headers: { accept: "application/json", "x-api-key": apiKey, ...(init.body ? { "content-type": "application/json" } : {}) },
      });
    } catch (err) {
      throw new RelayError("UPSTREAM_ERROR", "Relay did not answer.", err);
    }
    const body: unknown = await res.json().catch(() => null);
    return { status: res.status, body };
  }

  function fail(status: number, body: unknown): never {
    const text = errorText(body);
    if (status === 429) throw new RelayError("RATE_LIMITED", "Relay is busy. Try again shortly.");
    // A refused amount, token or route is the caller's to fix; a refused key or anything else is ours.
    if (status === 400) throw new RelayError("BAD_REQUEST", `Relay refused the transfer${text ? `: ${text}` : "."}`);
    throw new RelayError("UPSTREAM_ERROR", `Relay answered ${status}${text ? ` (${text})` : ""}.`);
  }

  return {
    async quote(req) {
      const { status, body } = await call("/quote/v3", {
        method: "POST",
        body: JSON.stringify({
          user: req.depositor,
          recipient: req.recipient,
          originChainId: req.originChainId,
          destinationChainId: req.destinationChainId,
          originCurrency: req.inputToken,
          destinationCurrency: req.outputToken,
          amount: req.amountRaw.toString(),
          tradeType: "EXACT_INPUT",
          // A failed fill is refunded on the origin chain to the wallet that paid, never to anyone else.
          refundTo: req.depositor,
          // A wallet that only approves and sends: no permit to sign and no deposit address to pay into.
          usePermit: false,
          useDepositAddress: false,
          explicitDeposit: true,
        }),
      });
      if (status !== 200) fail(status, body);
      const parsed = relayQuote.safeParse(body);
      if (!parsed.success) throw new RelayError("UPSTREAM_ERROR", "Relay sent a quote this API cannot read.", parsed.error);
      return parsed.data;
    },
    async status(requestId) {
      const { status, body } = await call(`/intents/status/v3?requestId=${encodeURIComponent(requestId)}`);
      if (status === 404) return null;
      if (status !== 200) fail(status, body);
      const parsed = relayStatus.safeParse(body);
      if (!parsed.success) throw new RelayError("UPSTREAM_ERROR", "Relay sent a status this API cannot read.", parsed.error);
      return parsed.data;
    },
  };
}
