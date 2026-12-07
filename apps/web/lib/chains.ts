import { externalByChain, tokensByChain, type Address } from "@levra/shared/addresses";
import { chains as sharedChains, chainBySlug, DEFAULT_CHAIN_ID, type ChainId, type ChainSlug } from "@levra/shared/chains";
import type { Deployment } from "@levra/shared/deployments";
import { baseDeployment } from "@levra/shared/deployments/base";
import { monadDeployment } from "@levra/shared/deployments/monad";
import { xlayerDeployment } from "@levra/shared/deployments/xlayer";
import { listMarkets, stocksByChain, type AnyStock, type MarketInfo } from "@levra/shared/markets";
import { http, type Chain as ViemChain, type Transport } from "viem";
import { base as baseDefaults, monad as monadDefaults, xLayer as xLayerDefaults } from "viem/chains";

/** Deployments of our contracts per chain. A chain is offered in the app only when it is listed here. */
const deployments: Partial<Record<ChainId, Deployment>> = { 143: monadDeployment, 8453: baseDeployment, 196: xlayerDeployment };

const rpcUrls: Record<ChainId, string | undefined> = {
  143: process.env.NEXT_PUBLIC_MONAD_RPC_URL || undefined,
  8453: process.env.NEXT_PUBLIC_BASE_RPC_URL || undefined,
  196: process.env.NEXT_PUBLIC_XLAYER_RPC_URL || undefined,
};

const viemDefaults: Record<ChainId, ViemChain> = { 143: monadDefaults, 8453: baseDefaults, 196: xLayerDefaults };

/** How the hard limit price is read for new positions: Chainlink style feeds on every chain (D-49, D-56, D-121). The old Anchored markets on Monad are close only. */
export type PriceSource = "anchored" | "chainlink";

export type WebChain = {
  id: ChainId;
  slug: ChainSlug;
  name: string;
  nativeSymbol: string;
  explorer: string;
  viem: ViemChain;
  transport: Transport;
  deployment: Deployment;
  morpho: Address;
  usdc: { address: Address; decimals: number };
  priceSource: PriceSource;
  stocks: Record<string, AnyStock>;
  /** Every deployed market with its stock. `closeOnly` ones only take closes (D-121). */
  markets: MarketInfo[];
};

function build(id: ChainId, deployment: Deployment): WebChain {
  const shared = sharedChains[id];
  const rpc = rpcUrls[id];
  const defaults = viemDefaults[id];
  if (defaults.id !== id) throw new Error(`viem chain id ${defaults.id} is not ${id}`);
  const viem = rpc ? { ...defaults, rpcUrls: { default: { http: [rpc] } } } : defaults;
  return {
    id,
    slug: shared.slug,
    name: shared.name,
    nativeSymbol: shared.nativeSymbol,
    explorer: shared.explorer,
    viem,
    transport: http(rpc),
    deployment,
    morpho: externalByChain[id].morpho,
    usdc: tokensByChain[id].USDC,
    priceSource: "chainlink",
    stocks: stocksByChain[id] as Record<string, AnyStock>,
    markets: listMarkets(deployment),
  };
}

/** Chains with our contracts deployed, in the order of shared/chains.ts. */
export const webChains: WebChain[] = (Object.keys(deployments).map(Number) as ChainId[])
  .sort((a, b) => Object.keys(sharedChains).indexOf(String(a)) - Object.keys(sharedChains).indexOf(String(b)))
  .map((id) => build(id, deployments[id]!));

const fallback = webChains.find((c) => c.id === DEFAULT_CHAIN_ID) ?? webChains[0]!;
export const defaultChain: WebChain = fallback;

export function webChainBySlug(slug: string): WebChain | undefined {
  const shared = chainBySlug(slug);
  return shared ? webChains.find((c) => c.id === shared.id) : undefined;
}

export function webChainById(id: number): WebChain | undefined {
  return webChains.find((c) => c.id === id);
}

/** Markets that take new positions: every market that is not close only. */
export function openMarkets(chain: WebChain): MarketInfo[] {
  return chain.markets.filter((m) => !m.closeOnly);
}

/**
 * The stock behind a symbol. With a market id it is that market's stock, so a position on an old close-only market
 * keeps its own token (aQQQ, not wQQQx). Without one it is the stock of the market that takes new positions.
 */
export function stockOn(chain: WebChain, symbol: string, marketId?: string): AnyStock | null {
  if (marketId) {
    const exact = chain.markets.find((m) => m.marketId.toLowerCase() === marketId.toLowerCase());
    if (exact) return exact.stock;
  }
  const open = openMarkets(chain).find((m) => m.symbol === symbol);
  if (open) return open.stock;
  return Object.hasOwn(chain.stocks, symbol) ? chain.stocks[symbol]! : null;
}

/** The stock symbol behind a token symbol, such as META for METAc. Tokens that are not a stock keep their own symbol. */
export function stockSymbolOf(chain: WebChain, tokenSymbol: string): string {
  const all = [...chain.markets.map((m) => m.stock), ...Object.values<AnyStock>(chain.stocks)];
  return all.find((s) => s.tokenSymbol === tokenSymbol)?.symbol ?? tokenSymbol;
}

/** Stocks that can be traded now on the chain, in deployment order. */
export function listedStocks(chain: WebChain): AnyStock[] {
  const seen = new Map<string, AnyStock>();
  for (const m of openMarkets(chain)) if (!seen.has(m.symbol)) seen.set(m.symbol, m.stock);
  return [...seen.values()];
}

/** The market that takes new positions for a symbol and side, or null. */
export function deployedMarketOn(chain: WebChain, symbol: string, side: "long" | "short") {
  const matches = openMarkets(chain).filter((m) => m.symbol === symbol && m.side === side);
  return matches[matches.length - 1] ?? null;
}

/** Puts the chain into an app path: /markets becomes /base/markets. */
export function chainPath(chain: Pick<WebChain, "slug">, path: string): string {
  return `/${chain.slug}${path.startsWith("/") ? path : `/${path}`}`;
}
