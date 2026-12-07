import { apiError, endpoints, type ApiErrorCode } from "@levra/shared/api";
import type { z } from "zod";

export const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || null;

/** The service address is not configured, so nothing can be asked. */
export class ApiUnavailableError extends Error {
  constructor() {
    super("The Levra service is not configured.");
    this.name = "ApiUnavailableError";
  }
}

export class ApiRequestError extends Error {
  constructor(
    readonly code: ApiErrorCode | "NETWORK" | "BAD_RESPONSE",
    message: string,
    readonly status?: number,
    /** From the `Retry-After` header of a 429. */
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

type Endpoints = typeof endpoints;
export type EndpointName = keyof Endpoints;
export type ApiResponse<N extends EndpointName> = Endpoints[N] extends { response: infer R extends z.ZodType } ? z.infer<R> : never;
export type ApiBody<N extends EndpointName> = Endpoints[N] extends { body: infer B extends z.ZodType } ? z.input<B> : never;

/** Endpoints that do not belong to one chain: health, the status of every chain, compliance, alerts and receipts. */
const GLOBAL_ENDPOINTS = new Set<EndpointName>(["health", "status", "prepared", "bridgeStatus", "chains", "eligibility", "termsAccept", "authNonce", "authSiwe", "alertsGet", "alertsPut", "alertsTelegramLink", "alertsTelegramUnlink", "receiptKeyGet", "receiptKeyPut", "receiptKeyDelete", "receipts"]);

/** The chain whose routes stay at /v1/... as aliases until the web app moves (D-60, BE-70). */
const ALIAS_CHAIN_ID = 143;

/** /v1/markets on Base becomes /v1/8453/markets (D-60). Monad keeps the alias. */
export function chainScopedPath(path: string, chainId: number | undefined): string {
  if (chainId === undefined || chainId === ALIAS_CHAIN_ID) return path;
  return path.replace(/^\/v1\//, `/v1/${chainId}/`);
}

export function isChainScoped(name: EndpointName): boolean {
  return !GLOBAL_ENDPOINTS.has(name);
}

type Options<N extends EndpointName> = {
  /** The chain for chain scoped endpoints. Ignored for global ones. */
  chainId?: number;
  params?: Record<string, string>;
  query?: Record<string, string | number | undefined>;
  body?: ApiBody<N>;
  token?: string;
  signal?: AbortSignal;
};

export function endpointUrl(path: string, params: Record<string, string> = {}, query: Options<EndpointName>["query"] = {}): string {
  if (!apiBaseUrl) throw new ApiUnavailableError();
  const filled = path.replace(/:([a-zA-Z]+)/g, (_, k: string) => encodeURIComponent(params[k] ?? ""));
  const qs = Object.entries(query ?? {})
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return `${apiBaseUrl}${filled}${qs ? `?${qs}` : ""}`;
}

/** Calls one endpoint and validates the answer against its shared schema. */
export async function api<N extends EndpointName>(name: N, opts: Options<N> = {}): Promise<ApiResponse<N>> {
  const ep = endpoints[name] as { method: string; path: string; response?: z.ZodType };
  const path = isChainScoped(name) ? chainScopedPath(ep.path, opts.chainId) : ep.path;
  return request(ep.method, endpointUrl(path, opts.params, opts.query), ep.response, opts) as Promise<ApiResponse<N>>;
}

/**
 * One call to a path that is not in the shared endpoint list yet, validated against its shared schema. Used for the
 * token deposit routes of BE-106 until they are added to `packages/shared/api/endpoints.ts`.
 */
export function apiPath<T extends z.ZodType>(method: "GET" | "POST", path: string, response: T, opts: { chainId?: number; query?: Options<EndpointName>["query"]; body?: unknown; signal?: AbortSignal } = {}): Promise<z.infer<T>> {
  const scoped = opts.chainId === undefined ? path : chainScopedPath(path, opts.chainId);
  return request(method, endpointUrl(scoped, {}, opts.query), response, { body: opts.body, signal: opts.signal }) as Promise<z.infer<T>>;
}

async function request(method: string, url: string, response: z.ZodType | undefined, opts: { body?: unknown; token?: string; signal?: AbortSignal }): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        ...(opts.body !== undefined ? { "content-type": "application/json" } : {}),
        ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiRequestError("NETWORK", "The Levra service could not be reached.");
  }
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const parsed = apiError.safeParse(json);
    const retryAfter = Number(res.headers.get("retry-after")) || undefined;
    if (parsed.success) throw new ApiRequestError(parsed.data.error.code, parsed.data.error.message, res.status, retryAfter);
    throw new ApiRequestError("BAD_RESPONSE", `The service answered with status ${res.status}.`, res.status);
  }
  if (!response) return json;
  const parsed = response.safeParse(json);
  if (!parsed.success) throw new ApiRequestError("BAD_RESPONSE", "The service sent data in an unexpected shape.", res.status);
  return parsed.data;
}
